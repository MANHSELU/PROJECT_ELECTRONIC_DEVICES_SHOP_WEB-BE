import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import {
  createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, findById, get, PASSWORD, patch, post, send, stockOf, useApi, withQuote,
} from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let tech: Row
let member: Row
let category: Row
let cpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  category = await createCategory('CPU')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 100000, 20)
})

function productForm(data: Record<string, unknown>, withImage = false): FormData {
  const form = new FormData()
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
  if (withImage) {
    form.append('images', new Blob([new Uint8Array([1, 2, 3])], { type: 'image/png' }), 'a.png')
  }
  return form
}

function newProduct(sku: string): FormData {
  return productForm({ name: 'New CPU', sku: sku, price: 1000, quantity: 7, categoryId: category.category_id }, true)
}

function counterOrder(needsAssembly = false) {
  return withQuote({
    customerName: 'Khach Vang Lai',
    customerPhone: '0987654321',
    paymentMethod: 'CASH',
    pickupAtStore: true,
    shippingFee: 0,
    depositAmount: 0,
    needsAssembly: needsAssembly,
    lines: [{ lineType: 'STOCK', productId: cpu.product_id, quantity: 1, unitPrice: 100000 }],
  })
}

async function createId(url: string, body: unknown, field = 'id'): Promise<number> {
  const result = await post(url, sale, body)
  expectStatus(result, 201)
  return result.body[field]
}

async function expectForbidden(user: Row, calls: [string, string, unknown?][]): Promise<void> {
  for (const [method, url, body] of calls) {
    const result = await send(method, url, user, body)
    assert.equal(result.status, 403, user.role + ' ' + method + ' ' + url)
  }
}

async function expectAllowed(user: Row, calls: [string, string, unknown?][]): Promise<void> {
  for (const [method, url, body] of calls) {
    const result = await send(method, url, user, body)
    assert.ok(![401, 403, 500].includes(result.status), user.role + ' ' + method + ' ' + url + ' ' + result.status)
  }
}

test('bảng phân quyền', async () => {
  const productUrl = '/api/admin/products/' + cpu.product_id
  const userUrl = '/api/admin/users/' + member.user_id
  await expectAllowed(admin, [
    ['GET', '/api/admin/dashboard'], ['GET', '/api/admin/settings'], ['GET', '/api/admin/vouchers'], ['GET', '/api/admin/users'], ['GET', '/api/admin/orders'],
  ])
  await expectForbidden(sale, [
    ['GET', '/api/admin/dashboard'], ['GET', '/api/admin/settings'], ['PATCH', '/api/admin/settings', {}],
    ['POST', '/api/admin/vouchers', {}], ['PATCH', '/api/admin/vouchers/1', {}], ['DELETE', '/api/admin/vouchers/1'],
    ['POST', '/api/admin/categories', { name: 'X' }], ['PATCH', '/api/admin/categories/' + category.category_id, { name: 'X' }],
    ['DELETE', '/api/admin/categories/' + category.category_id],
    ['GET', '/api/admin/users'], ['PATCH', userUrl + '/ban'], ['PATCH', userUrl + '/unban'], ['POST', '/api/admin/staff', {}],
    ['PATCH', userUrl + '/role', { role: 'SALE' }], ['POST', '/api/admin/products', newProduct('NEW-1')], ['DELETE', productUrl],
  ])
  await expectAllowed(sale, [
    ['GET', '/api/admin/vouchers'], ['GET', '/api/admin/orders'], ['GET', '/api/admin/orders/999'],
    ['PATCH', '/api/admin/orders/999/status', { status: 'READY' }], ['PATCH', '/api/admin/orders/999/payment', { paymentStatus: 'PAID' }],
    ['GET', '/api/admin/conversations'], ['GET', '/api/admin/messages/unread-count'], ['GET', '/api/admin/reviews'], ['DELETE', '/api/admin/reviews/999'],
    ['GET', '/api/admin/products'], ['GET', productUrl], ['PATCH', productUrl, productForm({ description: 'Mo ta moi' })],
    ['POST', productUrl + '/stock-adjust', { quantityChange: 1, reason: 'Kiem kho' }], ['GET', productUrl + '/stock-movements'], ['GET', '/api/notifications'],
  ])
  await expectForbidden(tech, [
    ['GET', '/api/admin/dashboard'], ['GET', '/api/admin/settings'], ['GET', '/api/admin/vouchers'], ['POST', '/api/admin/vouchers', {}],
    ['POST', '/api/admin/categories', { name: 'X' }], ['PATCH', userUrl + '/ban'], ['POST', '/api/admin/staff', {}],
    ['GET', '/api/admin/orders'], ['PATCH', '/api/admin/orders/999/status', { status: 'READY' }], ['GET', '/api/admin/conversations'],
    ['GET', '/api/admin/messages/unread-count'], ['GET', '/api/admin/reviews'], ['GET', '/api/admin/products'], ['GET', productUrl],
    ['PATCH', productUrl, productForm({ description: 'X' })], ['POST', '/api/admin/products', newProduct('NEW-2')],
    ['POST', productUrl + '/stock-adjust', { quantityChange: 1, reason: 'X' }], ['GET', productUrl + '/stock-movements'],
  ])
  await expectForbidden(member, [
    ['GET', '/api/admin/dashboard'], ['GET', '/api/admin/vouchers'], ['GET', '/api/admin/orders'],
    ['POST', productUrl + '/stock-adjust', { quantityChange: 1, reason: 'X' }],
  ])
  for (const user of [admin, sale, tech, member]) {
    const profile = await get('/api/profile', user)
    expectStatus(profile, 200)
    assert.equal(profile.body.role, user.role)
  }
})

test('nhân viên tự đổi mật khẩu', async () => {
  const body = { oldPassword: PASSWORD, newPassword: 'New@12345', newPasswordConfirm: 'New@12345' }
  expectStatus(await patch('/api/changePass', sale, body), 204)
  expectStatus(await patch('/api/changePass', tech, body), 204)
})

test('sale không đổi được giá, sku, danh mục, trạng thái', async () => {
  const url = '/api/admin/products/' + cpu.product_id
  await expectForbidden(sale, [
    ['PATCH', url, productForm({ price: 5000 })], ['PATCH', url, productForm({ priceTiers: [] })], ['PATCH', url, productForm({ isActive: false })],
    ['PATCH', url, productForm({ categoryId: category.category_id })], ['PATCH', url, productForm({ sku: 'OTHER' })],
  ])
  const saved = await findById('products', 'product_id', cpu.product_id)
  assert.equal(saved.product_price, 100000)
  assert.equal(saved.sku, 'CPU-001')
  assert.equal(saved.is_active, true)
  assert.equal((await patch(url, sale, productForm({ name: 'Ryzen 5 7600' }))).body.name, 'Ryzen 5 7600')
  assert.equal((await patch(url, admin, productForm({ price: 120000, quantity: 99 }))).body.price, 120000)
  assert.equal(await stockOf(cpu), 20)
})

test('tạo sản phẩm ghi tồn đầu kỳ', async () => {
  expectStatus(await post('/api/admin/products', admin, newProduct('NEW-9')), 201)
  const created = await db.findOne("SELECT * FROM products WHERE sku = 'NEW-9'")
  const movements = await db.findAll('SELECT * FROM stock_movement WHERE product_id = ?', [created?.product_id])
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'ADJUSTMENT')
  assert.equal(movements[0].quantity_change, 7)
  assert.equal(movements[0].quantity_after, 7)
  assert.equal(movements[0].reason, 'Tồn đầu kỳ')
})

test('admin chỉ xem báo giá', async () => {
  const quote = { customerName: 'Tran Van B', customerPhone: '0987654321', lines: [{ lineType: 'STOCK', productId: cpu.product_id, quantity: 1 }] }
  const url = '/api/admin/quotes/' + (await createId('/api/admin/quotes', quote))
  await expectForbidden(admin, [['POST', '/api/admin/quotes', quote], ['PATCH', url, quote], ['POST', url + '/send'], ['POST', url + '/cancel']])
  expectStatus(await post(url + '/send', sale), 200)
  assert.equal((await get('/api/admin/quotes', admin)).body.totalElements, 1)
  const detail = await get(url, admin)
  assert.equal(detail.body.status, 'SENT')
  expectStatus(await get('/api/quotes/view/' + detail.body.shareToken, admin), 200)
})

test('admin không tạo hay sửa đơn, chỉ hủy', async () => {
  const orderId = await createId('/api/admin/orders', await counterOrder(), 'orderId')
  const url = '/api/admin/orders/' + orderId
  await expectForbidden(admin, [
    ['POST', '/api/admin/orders', await counterOrder()], ['PATCH', url, { note: 'x' }], ['PATCH', url + '/status', { status: 'SHIPPING' }],
    ['PATCH', url + '/payment', { paymentStatus: 'PAID', method: 'BANK_TRANSFER' }],
    ['POST', url + '/receipts', { type: 'COLLECT', method: 'BANK_TRANSFER', amount: 1000 }],
  ])
  expectStatus(await patch(url + '/status', admin, { status: 'DELIVERED' }), 403, 4009)
  assert.equal((await get(url, admin)).body.status, 'READY')
  assert.equal((await get(url + '/receipts', admin)).body.length, 0)

  const webOrder = await createOrderWithStatus(member, cpu, 1, 'PENDING')
  const webUrl = '/api/admin/orders/' + webOrder.order_id + '/status'
  expectStatus(await patch(webUrl, admin, { status: 'READY' }), 403)
  const cancelled = await patch(webUrl, admin, { status: 'CANCELLED', note: 'Khach bom hang', trackingCode: 'X1' })
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.status, 'CANCELLED')
  assert.equal(cancelled.body.trackingCode, null)
})

test('admin xem và hủy phiếu thu, không làm ca', async () => {
  const orderId = await createId('/api/admin/orders', await counterOrder(), 'orderId')
  const shiftId = await createId('/api/admin/shifts/open', { openingCash: 0 })
  const receiptId = await createId('/api/admin/orders/' + orderId + '/receipts', { type: 'COLLECT', method: 'CASH', amount: 50000 })
  await expectForbidden(admin, [['POST', '/api/admin/shifts/open', { openingCash: 0 }], ['POST', '/api/admin/shifts/current/close', { countedCash: 0 }]])
  expectStatus(await get('/api/admin/shifts/current', admin), 204)
  assert.equal((await get('/api/admin/shifts', admin)).body.totalElements, 1)
  expectStatus(await get('/api/admin/shifts/' + shiftId, admin), 200)
  assert.equal((await get('/api/admin/receipts', admin)).body.totalElements, 1)
  expectStatus(await post('/api/admin/receipts/' + receiptId + '/cancel', sale, { reason: 'Nham' }), 403)
  expectStatus(await post('/api/admin/receipts/' + receiptId + '/cancel', admin, { reason: 'Nham don' }), 200)
})

test('admin chỉ xem khách hàng, lắp ráp, bảo hành và không dùng Build PC', async () => {
  const orderId = await createId('/api/admin/orders', await counterOrder(true), 'orderId')
  const note = await post('/api/admin/customer-profiles/0987654321/notes', sale, { content: 'Goi lai' })
  expectStatus(note, 200)
  const build = { name: 'Cau hinh', template: true, items: [{ productId: cpu.product_id, quantity: 1 }] }
  const buildUrl = '/api/admin/pc-builds/' + (await createId('/api/admin/pc-builds', build))
  const ticket = { productName: 'Chuot', customerName: 'Khach', customerPhone: '0987654321', issueDescription: 'Hong nut', inWarranty: true, overrideReason: 'Co phieu' }
  const ticketUrl = '/api/admin/warranties/' + (await createId('/api/admin/warranties', ticket))
  const jobUrl = '/api/tech/jobs/' + orderId
  await expectForbidden(admin, [
    ['POST', '/api/admin/customer-profiles/0987654321/notes', { content: 'x' }], ['PATCH', '/api/admin/customer-notes/' + note.body.id, { done: true }],
    ['GET', '/api/admin/pc-builder/slots'], ['GET', '/api/admin/pc-builder/parts?slot=CPU'], ['POST', '/api/admin/pc-builder/check', { items: [] }],
    ['GET', '/api/admin/pc-builds'], ['GET', buildUrl], ['POST', '/api/admin/pc-builds', build], ['PUT', buildUrl, build], ['DELETE', buildUrl],
    ['POST', jobUrl + '/claim'], ['POST', jobUrl + '/start'], ['POST', jobUrl + '/finish', { note: 'x' }],
    ['POST', jobUrl + '/report-issue', { orderDetailId: 1, quantity: 1, note: 'x' }],
    ['POST', '/api/admin/warranties', ticket], ['POST', ticketUrl + '/status', { status: 'CHECKING' }],
  ])
  assert.equal((await get('/api/admin/customer-profiles/0987654321', admin)).body.notes.length, 1)
  assert.equal((await get('/api/tech/jobs', admin)).body.length, 1)
  assert.equal((await get(ticketUrl, admin)).body.status, 'RECEIVED')
  await expectAllowed(admin, [
    ['GET', '/api/admin/customer-profiles'], ['GET', '/api/admin/customer-follow-ups'], ['GET', '/api/admin/warranties'],
    ['GET', '/api/admin/warranties/lookup?keyword=0987654321'], ['GET', '/api/admin/overview?period=30d&staffId=' + sale.user_id], ['GET', '/api/admin/todo'],
  ])
})
