import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { today } from '../src/utils/dates.ts'
import { createCategory, createProduct, createUser, db, expectStatus, get, patch, post, stockOf, useApi, withQuote } from './helpers.ts'

useApi()

const SHIFTS = '/api/admin/shifts'
let admin: Row
let sale: Row
let otherSale: Row
let tech: Row
let member: Row
let cpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  otherSale = await createUser('sale2@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  cpu = await createProduct('Ryzen 5', 'CPU-001', await createCategory('Linh kien'), 100000, 10)
})

async function counterOrder(extra: Record<string, any>) {
  return await withQuote({
    customerName: 'Khach Vang Lai',
    customerPhone: '0987654321',
    paymentMethod: 'CASH',
    pickupAtStore: true,
    shippingFee: 0,
    ...extra,
    lines: [{ lineType: 'STOCK', productId: cpu.product_id, quantity: 2, unitPrice: 95000 }],
  })
}

async function createOrder(user: Row, extra: Record<string, any> = {}): Promise<number> {
  const result = await post('/api/admin/orders', user, await counterOrder(extra))
  expectStatus(result, 201)
  return result.body.orderId
}

function receipt(type: string, method: string, amount: number, note?: string) {
  return { type: type, method: method, amount: amount, note: note }
}

async function addReceipt(user: Row, orderId: number, body: any) {
  return await post('/api/admin/orders/' + orderId + '/receipts', user, body)
}

async function openShift(user: Row, openingCash: number): Promise<number> {
  const result = await post(SHIFTS + '/open', user, { openingCash: openingCash })
  expectStatus(result, 201)
  return result.body.id
}

async function getOrder(orderId: number) {
  const result = await get('/api/admin/orders/' + orderId, admin)
  expectStatus(result, 200)
  return result.body
}

test('chưa mở ca thì không thu được tiền mặt', async () => {
  const orderId = await createOrder(sale)
  const rejected = await addReceipt(sale, orderId, receipt('COLLECT', 'CASH', 50000))
  expectStatus(rejected, 409, 30000)
  assert.equal(rejected.body.message, 'Bạn cần mở ca trước khi thu tiền mặt')

  const bank = await addReceipt(sale, orderId, receipt('DEPOSIT', 'BANK_TRANSFER', 50000))
  expectStatus(bank, 201)
  assert.equal(bank.body.code, 'PT' + today().replaceAll('-', '').substring(2) + '001')
  assert.equal(bank.body.shiftId, null)

  const order = await getOrder(orderId)
  assert.equal(order.paidAmount, 50000)
  assert.equal(order.depositAmount, 50000)
  assert.equal(order.remaining, 140000)

  expectStatus(await addReceipt(tech, orderId, receipt('COLLECT', 'BANK_TRANSFER', 1000)), 403)
  expectStatus(await addReceipt(member, orderId, receipt('COLLECT', 'BANK_TRANSFER', 1000)), 403)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 0)), 400, 30009)
  expectStatus(await addReceipt(sale, orderId, { amount: 1000 }), 400, 30008)
  expectStatus(await addReceipt(sale, orderId, undefined), 400, 30008)
})

test('mở ca và chốt ca tính chênh lệch', async () => {
  expectStatus(await post(SHIFTS + '/current/close', sale, { countedCash: 0 }), 409, 30002)
  expectStatus(await get(SHIFTS + '/current', sale), 204)

  const shiftId = await openShift(sale, 500000)
  expectStatus(await post(SHIFTS + '/open', sale, { openingCash: 0 }), 409, 30001)

  const orderId = await createOrder(sale)
  expectStatus(await addReceipt(sale, orderId, receipt('DEPOSIT', 'CASH', 100000)), 201)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 50000)), 201)
  expectStatus(await addReceipt(sale, orderId, receipt('REFUND', 'CASH', 20000, 'Khach doi y')), 201)

  const current = await get(SHIFTS + '/current', sale)
  expectStatus(current, 200)
  assert.equal(current.body.id, shiftId)
  assert.equal(current.body.status, 'OPEN')
  assert.equal(current.body.cashTotal, 100000)
  assert.equal(current.body.bankTotal, 50000)
  assert.equal(current.body.refundTotal, 20000)
  assert.equal(current.body.expectedCash, 580000)
  assert.equal(current.body.receiptCount, 3)

  expectStatus(await post(SHIFTS + '/current/close', sale, {}), 400, 30004)
  expectStatus(await post(SHIFTS + '/current/close', sale, { countedCash: 570000 }), 400, 30005)
  const closed = await post(SHIFTS + '/current/close', sale, { countedCash: 570000, note: 'Thoi nham tien' })
  expectStatus(closed, 200)
  assert.equal(closed.body.status, 'CLOSED')
  assert.equal(closed.body.expectedCash, 580000)
  assert.equal(closed.body.countedCash, 570000)
  assert.equal(closed.body.difference, -10000)
  assert.equal(closed.body.note, 'Thoi nham tien')

  const shift = await get(SHIFTS + '/' + shiftId, sale)
  expectStatus(shift, 200)
  assert.equal(shift.body.receipts.length, 3)

  await openShift(sale, 200000)
  const balanced = await post(SHIFTS + '/current/close', sale, { countedCash: 200000 })
  expectStatus(balanced, 200)
  assert.equal(balanced.body.difference, 0)
})

test('tiền cọc khi lên đơn tạo phiếu thu', async () => {
  expectStatus(await post('/api/admin/orders', sale, await counterOrder({ depositAmount: 50000 })), 409, 30000)
  assert.equal((await db.findAll('SELECT * FROM orders')).length, 0)
  assert.equal(await stockOf(cpu), 10)

  const shiftId = await openShift(sale, 0)
  const orderId = await createOrder(sale, { depositAmount: 50000 })
  const order = await getOrder(orderId)
  assert.equal(order.depositAmount, 50000)
  assert.equal(order.paidAmount, 50000)
  assert.equal(order.remaining, 140000)
  assert.equal(order.paymentStatus, 'UNPAID')

  const receipts = await get('/api/admin/orders/' + orderId + '/receipts', sale)
  expectStatus(receipts, 200)
  assert.equal(receipts.body.length, 1)
  assert.equal(receipts.body[0].type, 'DEPOSIT')
  assert.equal(receipts.body[0].method, 'CASH')
  assert.equal(receipts.body[0].amount, 50000)
  assert.equal(receipts.body[0].shiftId, shiftId)

  const bankOrderId = await createOrder(otherSale, { depositAmount: 30000, depositMethod: 'BANK_TRANSFER' })
  const bankReceipts = await get('/api/admin/orders/' + bankOrderId + '/receipts', sale)
  expectStatus(bankReceipts, 200)
  assert.equal(bankReceipts.body[0].method, 'BANK_TRANSFER')

  expectStatus(await patch('/api/admin/orders/' + orderId, sale, { depositAmount: 60000 }), 400, 30018)
  const edited = await patch('/api/admin/orders/' + orderId, sale, { depositAmount: 50000, note: 'Giu nguyen coc' })
  expectStatus(edited, 200)
  assert.equal(edited.body.note, 'Giu nguyen coc')
})

test('đánh dấu đã trả tạo phiếu thu phần còn lại', async () => {
  const orderId = await createOrder(sale, { depositAmount: 40000, depositMethod: 'BANK_TRANSFER' })
  const paymentUrl = '/api/admin/orders/' + orderId + '/payment'
  expectStatus(await patch(paymentUrl, sale, { paymentStatus: 'PAID', method: 'CASH' }), 409, 30000)

  await openShift(sale, 0)
  const paid = await patch(paymentUrl, sale, { paymentStatus: 'PAID', method: 'CASH' })
  expectStatus(paid, 200)
  assert.equal(paid.body.paymentStatus, 'PAID')
  assert.equal(paid.body.paidAmount, 190000)
  assert.equal(paid.body.remaining, 0)

  const receipts = await get('/api/admin/orders/' + orderId + '/receipts', sale)
  expectStatus(receipts, 200)
  assert.equal(receipts.body.length, 2)
  assert.equal(receipts.body[1].type, 'COLLECT')
  assert.equal(receipts.body[1].method, 'CASH')
  assert.equal(receipts.body[1].amount, 150000)

  const fullOrderId = await createOrder(sale, { depositAmount: 190000, depositMethod: 'BANK_TRANSFER' })
  assert.equal((await getOrder(fullOrderId)).paymentStatus, 'PAID')
  expectStatus(await patch('/api/admin/orders/' + fullOrderId + '/payment', sale, { paymentStatus: 'PAID' }), 200)
  assert.equal((await get('/api/admin/orders/' + fullOrderId + '/receipts', sale)).body.length, 1)
})

test('kiểm tra thu quá và hoàn quá', async () => {
  const orderId = await createOrder(sale)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 200000)), 400, 30010)
  expectStatus(await addReceipt(sale, orderId, receipt('REFUND', 'BANK_TRANSFER', 1000, 'Hoan')), 400, 30011)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 100000)), 201)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 90001)), 400, 30010)
  expectStatus(await addReceipt(sale, orderId, receipt('REFUND', 'BANK_TRANSFER', 100000)), 400, 30012)
  expectStatus(await addReceipt(sale, orderId, receipt('REFUND', 'BANK_TRANSFER', 150000, 'Hoan het')), 400, 30011)

  const refund = await addReceipt(sale, orderId, receipt('REFUND', 'BANK_TRANSFER', 100000, 'Hoan het'))
  expectStatus(refund, 201)
  assert.ok(refund.body.code.startsWith('PC'))
  const order = await getOrder(orderId)
  assert.equal(order.paidAmount, 0)
  assert.equal(order.remaining, 190000)
  assert.equal(order.paymentStatus, 'REFUNDED')
})

test('chỉ admin hủy phiếu và ca đã chốt thì khóa', async () => {
  await openShift(sale, 0)
  const orderId = await createOrder(sale)
  const created = await addReceipt(sale, orderId, receipt('COLLECT', 'CASH', 190000))
  expectStatus(created, 201)
  const cancelUrl = '/api/admin/receipts/' + created.body.id + '/cancel'
  assert.equal((await getOrder(orderId)).paymentStatus, 'PAID')

  expectStatus(await post(cancelUrl, sale, { reason: 'Nham' }), 403)
  expectStatus(await post(cancelUrl, admin, {}), 400, 30014)
  const cancelled = await post(cancelUrl, admin, { reason: 'Nham don' })
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.cancelled, true)
  assert.equal(cancelled.body.cancelReason, 'Nham don')
  expectStatus(await post(cancelUrl, admin, { reason: 'Lan nua' }), 400, 30015)

  const order = await getOrder(orderId)
  assert.equal(order.paymentStatus, 'UNPAID')
  assert.equal(order.paidAmount, 0)
  assert.equal(order.remaining, 190000)

  const second = await addReceipt(sale, orderId, receipt('DEPOSIT', 'CASH', 10000))
  expectStatus(await post(SHIFTS + '/current/close', sale, { countedCash: 10000 }), 200)
  expectStatus(await post('/api/admin/receipts/' + second.body.id + '/cancel', admin, { reason: 'Nham' }), 400, 30016)
})

test('sale chỉ xem được ca của mình', async () => {
  const saleShift = await openShift(sale, 100000)
  const otherShift = await openShift(otherSale, 200000)

  const own = await get(SHIFTS, sale)
  expectStatus(own, 200)
  assert.equal(own.body.totalElements, 1)
  assert.equal(own.body.items[0].id, saleShift)
  const filtered = await get(SHIFTS + '?staffId=' + otherSale.user_id, sale)
  expectStatus(filtered, 200)
  assert.equal(filtered.body.totalElements, 1)
  assert.equal(filtered.body.items[0].id, saleShift)
  expectStatus(await get(SHIFTS + '/' + otherShift, sale), 403)

  const all = await get(SHIFTS, admin)
  expectStatus(all, 200)
  assert.equal(all.body.totalElements, 2)
  const byStaff = await get(SHIFTS + '?staffId=' + otherSale.user_id, admin)
  expectStatus(byStaff, 200)
  assert.equal(byStaff.body.totalElements, 1)
  assert.equal(byStaff.body.items[0].id, otherShift)
  expectStatus(await get(SHIFTS + '/' + otherShift, admin), 200)

  expectStatus(await get(SHIFTS + '/current', tech), 403)
  expectStatus(await get(SHIFTS + '/current', member), 403)
  expectStatus(await post(SHIFTS + '/open', tech, { openingCash: 0 }), 403)
  expectStatus(await get('/api/admin/receipts', tech), 403)
})

test('danh sách phiếu lọc và cộng tổng', async () => {
  await openShift(sale, 0)
  const orderId = await createOrder(sale)
  expectStatus(await addReceipt(sale, orderId, receipt('DEPOSIT', 'CASH', 60000)), 201)
  expectStatus(await addReceipt(sale, orderId, receipt('COLLECT', 'BANK_TRANSFER', 70000)), 201)
  expectStatus(await addReceipt(sale, orderId, receipt('REFUND', 'CASH', 10000, 'Bot gia')), 201)

  const all = await get('/api/admin/receipts', sale)
  expectStatus(all, 200)
  assert.equal(all.body.totalElements, 3)
  assert.equal(all.body.cashIn, 60000)
  assert.equal(all.body.cashOut, 10000)
  assert.equal(all.body.bankIn, 70000)
  assert.equal(all.body.receiptCount, 3)
  const firstId = all.body.items[2].id

  assert.equal((await get('/api/admin/receipts?method=CASH', sale)).body.totalElements, 2)
  assert.equal((await get('/api/admin/receipts?type=REFUND', sale)).body.totalElements, 1)
  assert.equal((await get('/api/admin/receipts?keyword=khach', sale)).body.totalElements, 3)
  assert.equal((await get('/api/admin/receipts?staffId=' + otherSale.user_id, sale)).body.totalElements, 0)
  assert.equal((await get('/api/admin/receipts?from=' + today() + '&to=' + today(), sale)).body.totalElements, 3)

  const one = await get('/api/admin/receipts/' + firstId, sale)
  expectStatus(one, 200)
  assert.equal(one.body.type, 'DEPOSIT')
  assert.equal(one.body.customerName, 'Khach Vang Lai')
  assert.equal(one.body.cancelReason, null)
})
