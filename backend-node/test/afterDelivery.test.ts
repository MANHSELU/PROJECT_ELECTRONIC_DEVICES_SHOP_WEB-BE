import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import {
  addToCart,
  createCategory,
  createOrderWithStatus,
  createProduct,
  createUser,
  db,
  expectStatus,
  findById,
  get,
  orderJson,
  patch,
  post,
  stockOf,
  useApi,
} from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let member: Row
let cpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
  cpu = await createProduct('Ryzen 5', 'CPU-001', await createCategory('CPU'), 1000000, 5)
  await setWarranty(36)
})

async function setWarranty(months: number): Promise<void> {
  await db.execute('UPDATE products SET warranty_months = ? WHERE product_id = ?', [months, cpu.product_id])
}

async function changeStatus(user: Row, orderId: number, body: any) {
  return await patch('/api/admin/orders/' + orderId + '/status', user, body)
}

async function createShippingWebOrder(): Promise<number> {
  await addToCart(member, cpu, 2)
  const created = await post('/api/orders', member, orderJson())
  expectStatus(created, 201)
  const orderId = created.body.orderId
  expectStatus(await changeStatus(sale, orderId, { status: 'READY' }), 200)
  expectStatus(await changeStatus(sale, orderId, { status: 'SHIPPING', trackingCode: 'VN1', shippingUnit: 'GHN' }), 200)
  return orderId
}

async function orderFromQuote(line: any, extra: Record<string, any> = {}) {
  const quote = await post('/api/admin/quotes', sale, { customerName: 'Tran Van B', customerPhone: '0987654321', lines: [line] })
  expectStatus(quote, 201)
  const order = await post('/api/admin/orders', sale, { quoteId: quote.body.id, paymentMethod: 'CASH', pickupAtStore: true, ...extra })
  expectStatus(order, 201)
  return order.body
}

function stockLine() {
  return { lineType: 'STOCK', productId: cpu.product_id, quantity: 1 }
}

async function openShift(): Promise<void> {
  expectStatus(await post('/api/admin/shifts/open', sale, { openingCash: 0 }), 201)
}

async function checkingTicket(body: any): Promise<number> {
  const created = await post('/api/admin/warranties', sale, body)
  expectStatus(created, 201)
  expectStatus(await post('/api/admin/warranties/' + created.body.id + '/status', sale, { status: 'CHECKING' }), 200)
  return created.body.id
}

function refund(amount: number, method: string) {
  return { status: 'DONE', resolution: 'REFUNDED', refundAmount: amount, refundMethod: method }
}

test('giao thất bại phải có lý do và trả lại kho', async () => {
  const orderId = await createShippingWebOrder()
  assert.equal(await stockOf(cpu), 3)
  expectStatus(await changeStatus(sale, orderId, { status: 'CANCELLED' }), 400, 33000)
  assert.equal(await stockOf(cpu), 3)

  const cancelled = await changeStatus(sale, orderId, { status: 'CANCELLED', note: 'Khach khong nhan' })
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.status, 'CANCELLED')
  assert.equal(cancelled.body.refundDue, 0)
  assert.equal(await stockOf(cpu), 5)
})

test('giao thất bại gửi lại được mà không đụng tới kho', async () => {
  const orderId = await createShippingWebOrder()
  expectStatus(await changeStatus(sale, orderId, { status: 'READY', trackingCode: 'VN1' }), 400)
  const order = await changeStatus(sale, orderId, { status: 'READY', trackingCode: 'VN1', note: 'Khach hen lai' })
  expectStatus(order, 200)
  assert.equal(order.body.status, 'READY')
  assert.equal(order.body.trackingCode, null)
  assert.equal(await stockOf(cpu), 3)
  const again = await changeStatus(sale, orderId, { status: 'SHIPPING', trackingCode: 'VN2', shippingUnit: 'GHN' })
  expectStatus(again, 200)
  assert.equal(again.body.trackingCode, 'VN2')
})

test('khách không hủy được khi đang giao', async () => {
  const orderId = await createShippingWebOrder()
  expectStatus(await patch('/api/orders/' + orderId + '/cancel', member), 400)
  assert.equal(await stockOf(cpu), 3)
})

test('bảo hành chốt tại lúc bán', async () => {
  const order = await orderFromQuote(stockLine())
  expectStatus(await changeStatus(sale, order.orderId, { status: 'DELIVERED' }), 200)
  await setWarranty(12)
  const found = await get('/api/admin/warranties/lookup?keyword=0987654321', sale)
  expectStatus(found, 200)
  assert.equal(found.body[0].warrantyMonths, 36)
})

test('đơn web cũng giữ thời hạn bảo hành', async () => {
  const orderId = await createShippingWebOrder()
  expectStatus(await changeStatus(sale, orderId, { status: 'DELIVERED' }), 200)
  await setWarranty(12)
  const order = await get('/api/admin/orders/' + orderId, sale)
  const found = await get('/api/admin/warranties/lookup?keyword=' + order.body.orderCode, sale)
  assert.equal(found.body[0].warrantyMonths, 36)
})

test('dòng hàng ngoài giữ bảo hành từ báo giá', async () => {
  const order = await orderFromQuote({ lineType: 'CUSTOM', name: 'Tan nuoc AIO', quantity: 1, unitPrice: 2000000, warrantyMonths: 24 })
  await db.execute("UPDATE orders SET status = 'DELIVERED' WHERE order_id = ?", [order.orderId])
  const found = await get('/api/admin/warranties/lookup?keyword=0987654321', sale)
  assert.equal(found.body[0].warrantyMonths, 24)
  assert.equal(found.body[0].inWarranty, true)
})

test('hoàn tiền bảo hành tạo phiếu chi trong ca', async () => {
  await openShift()
  const order = await orderFromQuote(stockLine())
  const orderId = order.orderId
  expectStatus(await changeStatus(sale, orderId, { status: 'DELIVERED' }), 200)
  const ticketId = await checkingTicket({ orderDetailId: order.items[0].orderDetailId, issueDescription: 'Loi' })
  const url = '/api/admin/warranties/' + ticketId + '/status'

  expectStatus(await post(url, sale, refund(300000, 'CASH')), 400, 30011)
  const collect = { type: 'COLLECT', method: 'CASH', amount: 1000000 }
  expectStatus(await post('/api/admin/orders/' + orderId + '/receipts', sale, collect), 201)
  expectStatus(await post(url, sale, { status: 'DONE', resolution: 'REFUNDED', refundAmount: 300000 }), 400, 33002)
  expectStatus(await post(url, sale, refund(300000, 'CASH')), 200)

  const shift = await get('/api/admin/shifts/current', sale)
  assert.equal(shift.body.refundTotal, 300000)
  assert.equal(shift.body.expectedCash, 700000)
  const after = await get('/api/admin/orders/' + orderId, sale)
  assert.equal(after.body.paymentStatus, 'PAID')
  assert.equal(after.body.paidAmount, 700000)
  assert.equal(after.body.remaining, 0)
})

test('hoàn tiền bảo hành lỗi thì phiếu giữ nguyên', async () => {
  const ticketId = await checkingTicket({ productName: 'Chuot', customerName: 'Khach', customerPhone: '0912345678', issueDescription: 'Liet nut' })
  expectStatus(await post('/api/admin/warranties/' + ticketId + '/status', sale, refund(100000, 'BANK_TRANSFER')), 400, 33001)
  assert.equal((await get('/api/admin/warranties/' + ticketId, sale)).body.status, 'CHECKING')
})

test('đơn hủy đã thu tiền nằm trong danh sách cần hoàn', async () => {
  await openShift()
  const order = await orderFromQuote(stockLine(), { depositAmount: 200000, depositMethod: 'CASH' })
  const orderId = order.orderId
  assert.equal((await get('/api/admin/todo', sale)).body.ordersNeedRefund, 0)

  const cancelled = await changeStatus(admin, orderId, { status: 'CANCELLED', note: 'Khach doi y' })
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.refundDue, 200000)
  assert.equal((await get('/api/admin/todo', sale)).body.ordersNeedRefund, 1)
  const waiting = await get('/api/admin/orders?needRefund=true', sale)
  assert.equal(waiting.body.totalElements, 1)
  assert.equal(waiting.body.items[0].refundDue, 200000)

  const refundReceipt = { type: 'REFUND', method: 'CASH', amount: 200000, note: 'Hoan coc' }
  expectStatus(await post('/api/admin/orders/' + orderId + '/receipts', sale, refundReceipt), 201)
  assert.equal((await get('/api/admin/todo', sale)).body.ordersNeedRefund, 0)
  assert.equal((await get('/api/admin/orders?needRefund=true', sale)).body.totalElements, 0)
  assert.equal((await get('/api/admin/orders/' + orderId, sale)).body.refundDue, 0)
})

test('đơn VNPay đã hủy hoàn tiền được', async () => {
  const order = await createOrderWithStatus(member, cpu, 1, 'READY')
  await db.execute("UPDATE orders SET payment_method = 'VNPAY', payment_status = 'PAID' WHERE order_id = ?", [order.order_id])
  const cancelled = await changeStatus(sale, order.order_id, { status: 'CANCELLED', note: 'Het hang' })
  assert.equal(cancelled.body.refundDue, 1000000)
  const refundReceipt = { type: 'REFUND', method: 'BANK_TRANSFER', amount: 1000000, note: 'Hoan VNPay' }
  expectStatus(await post('/api/admin/orders/' + order.order_id + '/receipts', sale, refundReceipt), 201)

  const after = await findById('orders', 'order_id', order.order_id)
  assert.equal(after.payment_status, 'REFUNDED')
  assert.equal(after.paid_amount, 0)
})
