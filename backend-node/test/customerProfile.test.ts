import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addDays, now, toDateText, toDateTimeText, today } from '../src/utils/dates.ts'
import { normalizePhone } from '../src/utils/phone.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, findById, get, patch, post, useApi } from './helpers.ts'

useApi()

let admin: Row
let saleOne: Row
let saleTwo: Row
let technician: Row
let member: Row
let cpu: Row
let quoteNumber = 0

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  saleOne = await createUser('sale1@test.com', 'SALE')
  saleTwo = await createUser('sale2@test.com', 'SALE')
  technician = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  await db.execute('UPDATE users SET user_name = ?, phone = ? WHERE user_id = ?', ['Nguyen Van Member', '+84 912 345 678', member.user_id])
  cpu = await createProduct('Ryzen 5', 'CPU-R5', await createCategory('CPU'), 1000000, 100)
})

async function createWebOrder(status: string, method: string, paymentStatus: string): Promise<void> {
  const order = await createOrderWithStatus(member, cpu, 1, status)
  await db.execute('UPDATE orders SET payment_method = ?, payment_status = ? WHERE order_id = ?', [method, paymentStatus, order.order_id])
}

async function createCounterOrder(name: string, phone: string, status: string, paymentStatus: string): Promise<void> {
  await db.insert('orders', {
    status: status,
    source: 'STAFF',
    payment_method: 'CASH',
    payment_status: paymentStatus,
    customer_name: name,
    customer_phone: phone,
    total_price: cpu.product_price * 2,
    deposit_amount: 500000,
    created_by: saleOne.user_id,
    created_at: now(),
    order_date: now(),
    order_code: 'DH-TEST-' + process.hrtime.bigint(),
  })
}

async function createQuote(creator: Row, name: string, phone: string, status: string, days: number): Promise<void> {
  quoteNumber++
  await db.insert('quote', {
    quote_code: 'BG-TEST-' + quoteNumber,
    customer_name: name,
    customer_phone: phone,
    created_by: creator.user_id,
    status: status,
    valid_until: toDateTimeText(addDays(new Date(), days)),
    subtotal: 700000,
    created_at: now(),
  })
}

async function createNote(creator: Row, days: number | null, done: boolean): Promise<void> {
  await db.insert('customer_note', {
    customer_key: '0988777666',
    content: 'Goi lai cho 0988777666',
    follow_up_date: days === null ? null : toDateText(addDays(new Date(), days)),
    done: done,
    created_by: creator.user_id,
    created_at: now(),
  })
}

async function readJson(url: string, user: Row): Promise<any> {
  const result = await get(url, user)
  expectStatus(result, 200)
  return result.body
}

test('chuẩn hóa số điện thoại', () => {
  assert.equal(normalizePhone('+84 912 345 678'), '0912345678')
  assert.equal(normalizePhone('0912.345.678'), '0912345678')
  assert.equal(normalizePhone('84912345678'), '0912345678')
  assert.equal(normalizePhone(null), '')
})

test('hồ sơ gộp đơn web và đơn tại quầy cùng số điện thoại', async () => {
  await createWebOrder('DELIVERED', 'COD', 'UNPAID')
  await createCounterOrder('Anh Member', '0912 345 678', 'READY', 'UNPAID')
  await createCounterOrder('Khach Le', '0988777666', 'READY', 'PAID')
  await createQuote(saleOne, 'Anh Member', '+84912345678', 'SENT', 5)

  const profile = await readJson('/api/admin/customer-profiles/0912345678', saleOne)
  assert.equal(profile.info.key, '0912345678')
  assert.equal(profile.info.name, 'Nguyen Van Member')
  assert.equal(profile.info.hasAccount, true)
  assert.equal(profile.info.userId, member.user_id)
  assert.equal(profile.info.openQuoteCount, 1)
  assert.equal(profile.orders.length, 2)
  assert.equal(profile.quotes.length, 1)
  assert.equal(profile.stats.orderCount, 2)
  assert.equal(profile.orders[0].remaining, 1500000)
  assert.equal(profile.orders[0].source, 'STAFF')

  assert.equal((await readJson('/api/admin/customer-profiles/+84912345678', saleOne)).orders.length, 2)
  assert.equal((await readJson('/api/admin/customer-profiles/u' + member.user_id, saleOne)).info.key, '0912345678')
  assert.equal((await readJson('/api/admin/customer-profiles/0901234567', saleOne)).info.key, '0912345678')
  assert.equal((await readJson('/api/admin/customer-profiles', admin)).totalElements, 2)

  const search = await readJson('/api/admin/customer-profiles?keyword=0988', admin)
  assert.equal(search.totalElements, 1)
  assert.equal(search.items[0].name, 'Khach Le')
  assert.equal(search.items[0].hasAccount, false)
  assert.equal((await readJson('/api/admin/customer-profiles?keyword=member', admin)).totalElements, 1)
})

test('tổng chi tiêu theo quy tắc doanh thu', async () => {
  await createWebOrder('DELIVERED', 'COD', 'UNPAID')
  await createWebOrder('SHIPPING', 'COD', 'UNPAID')
  await createWebOrder('READY', 'VNPAY', 'PAID')
  await createWebOrder('CANCELLED', 'BANK_TRANSFER', 'UNPAID')
  await createCounterOrder('Anh Member', '0912345678', 'DELIVERED', 'UNPAID')
  await createCounterOrder('Khach Le', '0988777666', 'READY', 'UNPAID')

  const stats = (await readJson('/api/admin/customer-profiles/0912345678', admin)).stats
  assert.equal(stats.totalSpent, 4000000)
  assert.equal(stats.orderCount, 4)
  assert.equal(stats.cancelledCount, 1)
  assert.equal(stats.averageOrderValue, 1333333)

  const list = await readJson('/api/admin/customer-profiles?sort=spent', admin)
  assert.equal(list.items[0].key, '0912345678')
  assert.equal(list.items[0].totalSpent, 4000000)
  assert.equal(list.items[1].totalSpent, 0)
  expectStatus(await get('/api/admin/customer-profiles?sort=name', admin), 400, 29002)
  expectStatus(await get('/api/admin/customer-profiles?size=0', admin), 400, 29001)
})

test('khách không có số điện thoại dùng mã người dùng', async () => {
  const noPhone = await createUser('nophone@test.com', 'MEMBER')
  await db.execute('UPDATE users SET phone = NULL WHERE user_id = ?', [noPhone.user_id])
  const profile = await readJson('/api/admin/customer-profiles/u' + noPhone.user_id, saleOne)
  assert.equal(profile.info.key, 'u' + noPhone.user_id)
  assert.equal(profile.info.email, 'nophone@test.com')
  expectStatus(await get('/api/admin/customer-profiles/0999999999', saleOne), 404, 29000)
})

test('sale thêm ghi chú và chỉ người tạo được đánh dấu', async () => {
  await createCounterOrder('Khach Le', '0988777666', 'READY', 'UNPAID')
  const created = await post('/api/admin/customer-profiles/0988.777.666/notes', saleOne, { content: 'Khach hen goi lai', followUpDate: today() })
  expectStatus(created, 200)
  assert.equal(created.body.customerKey, '0988777666')
  assert.equal(created.body.done, false)
  assert.equal(created.body.followUpDate, today())
  expectStatus(await post('/api/admin/customer-profiles/0988777666/notes', saleOne, { content: '  ' }), 400, 29003)
  assert.equal((await readJson('/api/admin/customer-profiles/0988777666', saleTwo)).notes.length, 1)

  const url = '/api/admin/customer-notes/' + created.body.id
  expectStatus(await patch(url, saleTwo, { done: true }), 403, 29005)
  expectStatus(await patch(url, saleOne, {}), 400, 29006)
  const ticked = await patch(url, saleOne, { done: true })
  expectStatus(ticked, 200)
  assert.equal(ticked.body.done, true)
  expectStatus(await patch(url, admin, { done: false }), 403)
  const unticked = await patch(url, saleOne, { done: false })
  expectStatus(unticked, 200)
  assert.equal(unticked.body.done, false)
  assert.equal((await findById('customer_note', 'note_id', created.body.id)).done, false)
  expectStatus(await patch('/api/admin/customer-notes/9999', saleOne, { done: true }), 404, 29004)
})

test('việc cần chăm sóc theo từng sale và admin xem hết', async () => {
  await createCounterOrder('Khach Le', '0988777666', 'READY', 'UNPAID')
  await createNote(saleOne, 0, false)
  await createNote(saleOne, -2, false)
  await createNote(saleOne, 1, false)
  await createNote(saleOne, -1, true)
  await createNote(saleOne, null, false)
  await createNote(saleTwo, 0, false)
  await createQuote(saleOne, 'Khach Le', '0988777666', 'SENT', 2)
  await createQuote(saleOne, 'Khach Le', '0988777666', 'SENT', 10)
  await createQuote(saleOne, 'Khach Le', '0988777666', 'DRAFT', 1)
  await createQuote(saleTwo, 'Khach Khac', '0977111222', 'SENT', 1)

  const items = await readJson('/api/admin/customer-follow-ups', saleOne)
  assert.equal(items.length, 3)
  assert.equal(items[0].type, 'NOTE')
  assert.equal(items[0].dueDate, toDateText(addDays(new Date(), -2)))
  assert.equal(items[0].customerName, 'Khach Le')
  assert.equal(items[0].link, '/admin/customers/0988777666')
  assert.equal(items[2].type, 'QUOTE')
  assert.equal(items[2].customerKey, '0988777666')
  assert.equal((await readJson('/api/admin/customer-follow-ups', admin)).length, 5)
})

test('kỹ thuật viên và khách không được xem hồ sơ', async () => {
  expectStatus(await get('/api/admin/customer-profiles', technician), 403)
  expectStatus(await get('/api/admin/customer-profiles/0912345678', technician), 403)
  expectStatus(await get('/api/admin/customer-follow-ups', technician), 403)
  expectStatus(await post('/api/admin/customer-profiles/0912345678/notes', technician, { content: 'x' }), 403)
  expectStatus(await get('/api/admin/customer-profiles', member), 403)
})

test('tra cứu khách hàng vẫn chạy', async () => {
  const result = await get('/api/admin/customers?keyword=member', saleOne)
  expectStatus(result, 200)
  assert.equal(result.body[0].email, 'member@test.com')
})
