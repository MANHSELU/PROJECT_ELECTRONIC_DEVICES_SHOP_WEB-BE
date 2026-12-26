import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import ExcelJS from 'exceljs'
import type { Row } from '../src/db.ts'
import { addDays, addMonths, toDateText, toDateTimeText } from '../src/utils/dates.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, get, post, send, stockOf, useApi } from './helpers.ts'

const OLD_TITLES = ['Tên sản phẩm', 'SKU', 'Danh mục', 'Hãng sản xuất', 'Mã nhà sản xuất', 'Giá bán', 'Số lượng đặt tối thiểu', 'Mô tả', 'Đang bán']
const NEW_TITLES = [...OLD_TITLES, 'Bảo hành (tháng)']
const MANUAL_TICKET = { productName: 'Chuot', customerName: 'Khach', customerPhone: '0912345678', issueDescription: 'Liet nut' }

useApi()

let admin: Row
let sale: Row
let technician: Row
let member: Row
let otherMember: Row
let cpu: Row
let cable: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  technician = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  otherMember = await createUser('other@test.com', 'MEMBER')
  const category = await createCategory('CPU')
  cpu = await createProduct('Ryzen 5 7600', 'CPU-001', category, 4790000, 5)
  await db.execute('UPDATE products SET warranty_months = 36 WHERE product_id = ?', [cpu.product_id])
  cable = await createProduct('Cap SATA', 'CAB-001', category, 50000, 10)
})

function monthsAgo(months: number): Date {
  const date = addMonths(new Date(), -months)
  date.setMilliseconds(0)
  return date
}

function secondsText(date: Date): string {
  return toDateTimeText(date).substring(0, 19)
}

async function createDeliveredOrder(owner: Row, product: Row, deliveredAt = monthsAgo(1)): Promise<Row> {
  const order = await createOrderWithStatus(owner, product, 1, 'DELIVERED')
  await db.insert('order_status_history', {
    order_id: order.order_id,
    from_status: 'SHIPPING',
    to_status: 'DELIVERED',
    changed_by: 'admin',
    changed_at: toDateTimeText(deliveredAt),
  })
  return order
}

async function firstDetailId(order: Row): Promise<number> {
  const detail = await db.findOne('SELECT order_detail_id FROM order_detail WHERE order_id = ?', [order.order_id])
  assert.ok(detail)
  return detail.order_detail_id
}

async function ticketJson(order: Row) {
  return {
    orderDetailId: await firstDetailId(order),
    serialNumber: 'SN123',
    issueDescription: 'Khong len nguon',
    accessories: 'Hop',
    physicalCondition: 'Tray nhe',
  }
}

async function createTicket(actor: Row, json: unknown): Promise<number> {
  const result = await post('/api/admin/warranties', actor, json)
  expectStatus(result, 201)
  return result.body.id
}

async function moveTo(ticketId: number, actor: Row, json: unknown) {
  return await post('/api/admin/warranties/' + ticketId + '/status', actor, json)
}

test('tra cứu tính hạn bảo hành từ lúc giao hàng', async () => {
  const deliveredAt = monthsAgo(6)
  const order = await createDeliveredOrder(member, cpu, deliveredAt)
  await createDeliveredOrder(member, cpu, monthsAgo(40))
  await createOrderWithStatus(member, cpu, 1, 'SHIPPING')

  const byCode = await get('/api/admin/warranties/lookup?keyword=' + order.order_code, sale)
  expectStatus(byCode, 200)
  assert.equal(byCode.body.length, 1)
  assert.equal(byCode.body[0].orderCode, order.order_code)
  assert.equal(byCode.body[0].productId, cpu.product_id)
  assert.equal(byCode.body[0].warrantyMonths, 36)
  assert.equal(byCode.body[0].soldAt, secondsText(deliveredAt))
  assert.equal(byCode.body[0].warrantyUntil, secondsText(addMonths(deliveredAt, 36)))
  assert.equal(byCode.body[0].inWarranty, true)
  assert.equal(byCode.body[0].customerPhone, '0901234567')

  const byPhone = await get('/api/admin/warranties/lookup?keyword=0901 234 567', admin)
  expectStatus(byPhone, 200)
  assert.equal(byPhone.body.length, 2)
  assert.equal(byPhone.body[0].inWarranty, false)
  assert.equal(byPhone.body[1].inWarranty, true)
  expectStatus(await get('/api/admin/warranties/lookup?keyword=', admin), 400, 28001)
})

test('không có lịch sử giao thì tính từ ngày tạo đơn', async () => {
  const order = await createOrderWithStatus(member, cpu, 1, 'DELIVERED')
  const createdAt = monthsAgo(2)
  await db.execute('UPDATE orders SET created_at = ? WHERE order_id = ?', [toDateTimeText(createdAt), order.order_id])
  const result = await get('/api/admin/warranties/lookup?keyword=' + order.order_code, admin)
  expectStatus(result, 200)
  assert.equal(result.body[0].soldAt, secondsText(createdAt))
  assert.equal(result.body[0].warrantyUntil, secondsText(addMonths(createdAt, 36)))
})

test('tạo phiếu sinh mã và chép thông tin đơn', async () => {
  const order = await createDeliveredOrder(member, cpu)
  const json = await ticketJson(order)
  const first = await post('/api/admin/warranties', sale, json)
  expectStatus(first, 201)
  assert.match(first.body.code, /^BH\d{9}$/)
  assert.ok(first.body.code.endsWith('001'))
  assert.equal(first.body.status, 'RECEIVED')
  assert.equal(first.body.orderId, order.order_id)
  assert.equal(first.body.productId, cpu.product_id)
  assert.equal(first.body.productName, 'Ryzen 5 7600')
  assert.equal(first.body.customerName, 'Nguoi Nhan')
  assert.equal(first.body.customerPhone, '0901234567')
  assert.equal(first.body.inWarranty, true)
  assert.equal(first.body.warrantyOverridden, false)
  assert.equal(first.body.history.length, 1)
  assert.equal(first.body.history[0].toStatus, 'RECEIVED')

  const second = await post('/api/admin/warranties', sale, json)
  expectStatus(second, 201)
  assert.ok(second.body.code.endsWith('002'))

  const manual = await post('/api/admin/warranties', sale, {
    productName: 'Laptop cu',
    customerName: 'Khach le',
    customerPhone: '0912 345 678',
    issueDescription: 'Man hinh soc',
  })
  expectStatus(manual, 201)
  assert.equal(manual.body.customerPhone, '0912345678')
  assert.equal(manual.body.orderId, null)
  assert.equal(manual.body.inWarranty, false)
  expectStatus(await post('/api/admin/warranties', sale, { productName: 'Laptop cu' }), 400, 28002)
})

test('đổi tình trạng bảo hành cần lý do và đơn phải đã giao', async () => {
  const order = await createDeliveredOrder(member, cpu)
  const json = { orderDetailId: await firstDetailId(order), issueDescription: 'Loi', inWarranty: false }
  expectStatus(await post('/api/admin/warranties', sale, json), 400, 28004)
  const result = await post('/api/admin/warranties', sale, { ...json, overrideReason: 'Chay no do nguon ngoai' })
  expectStatus(result, 201)
  assert.equal(result.body.inWarranty, false)
  assert.equal(result.body.warrantyOverridden, true)
  assert.equal(result.body.overrideReason, 'Chay no do nguon ngoai')
  const shipping = await createOrderWithStatus(member, cpu, 1, 'SHIPPING')
  expectStatus(await post('/api/admin/warranties', sale, await ticketJson(shipping)), 400, 28003)
})

test('luồng trạng thái chạy đúng và chặn chuyển sai', async () => {
  const ticketId = await createTicket(sale, await ticketJson(await createDeliveredOrder(member, cpu)))
  const supplierId = await db.insert('supplier', { name: 'NPP Hang', is_active: true })
  expectStatus(await moveTo(ticketId, sale, { status: 'DONE', resolution: 'REPAIRED' }), 409, 28005)
  const checking = await moveTo(ticketId, sale, { status: 'CHECKING' })
  expectStatus(checking, 200)
  assert.equal(checking.body.status, 'CHECKING')
  expectStatus(await moveTo(ticketId, sale, { status: 'SENT_TO_VENDOR' }), 400, 28009)

  const past = toDateText(addDays(new Date(), -2))
  const sent = await moveTo(ticketId, sale, { status: 'SENT_TO_VENDOR', supplierId: supplierId, expectedReturnDate: past, note: 'Gui hang' })
  expectStatus(sent, 200)
  assert.equal(sent.body.supplierName, 'NPP Hang')
  assert.equal(sent.body.expectedReturnDate, past)
  assert.equal(sent.body.overdue, true)
  const list = await get('/api/admin/warranties?status=SENT_TO_VENDOR', admin)
  expectStatus(list, 200)
  assert.equal(list.body.items.length, 1)
  assert.equal(list.body.items[0].overdue, true)
  assert.equal(list.body.statusCounts.SENT_TO_VENDOR, 1)
  assert.equal(list.body.statusCounts.RECEIVED, 0)

  expectStatus(await moveTo(ticketId, sale, { status: 'DONE' }), 400, 28008)
  const done = await moveTo(ticketId, sale, { status: 'DONE', resolution: 'REPLACED_FROM_VENDOR', note: 'Hang doi moi' })
  expectStatus(done, 200)
  assert.equal(done.body.resolution, 'REPLACED_FROM_VENDOR')
  assert.equal(done.body.overdue, false)
  const returned = await moveTo(ticketId, sale, { status: 'RETURNED' })
  expectStatus(returned, 200)
  assert.ok(returned.body.returnedAt)
  assert.equal(returned.body.history.length, 5)
  expectStatus(await moveTo(ticketId, sale, { status: 'CHECKING' }), 409)
})

test('từ chối cần lý do và hoàn tiền cần số tiền', async () => {
  const rejectId = await createTicket(sale, MANUAL_TICKET)
  expectStatus(await moveTo(rejectId, sale, { status: 'REJECTED' }), 400, 28007)
  const rejected = await moveTo(rejectId, sale, { status: 'REJECTED', note: 'Roi vo' })
  expectStatus(rejected, 200)
  assert.equal(rejected.body.rejectReason, 'Roi vo')

  const order = await createDeliveredOrder(member, cpu)
  await db.execute("UPDATE orders SET payment_status = 'PAID' WHERE order_id = ?", [order.order_id])
  const refundId = await createTicket(sale, await ticketJson(order))
  expectStatus(await moveTo(refundId, sale, { status: 'CHECKING' }), 200)
  expectStatus(await moveTo(refundId, sale, { status: 'DONE', resolution: 'REFUNDED' }), 400)
  const refunded = await moveTo(refundId, sale, { status: 'DONE', resolution: 'REFUNDED', refundAmount: 4790000, refundMethod: 'BANK_TRANSFER' })
  expectStatus(refunded, 200)
  assert.equal(refunded.body.refundAmount, 4790000)
})

test('hoàn tiền phiếu không gắn đơn hoặc thiếu hình thức bị chặn', async () => {
  const manualId = await createTicket(sale, MANUAL_TICKET)
  expectStatus(await moveTo(manualId, sale, { status: 'CHECKING' }), 200)
  expectStatus(await moveTo(manualId, sale, { status: 'DONE', resolution: 'REFUNDED', refundAmount: 1000 }), 400, 33001)
  const orderId = await createTicket(sale, await ticketJson(await createDeliveredOrder(member, cpu)))
  expectStatus(await moveTo(orderId, sale, { status: 'CHECKING' }), 200)
  expectStatus(await moveTo(orderId, sale, { status: 'DONE', resolution: 'REFUNDED', refundAmount: 1000 }), 400, 33002)
  expectStatus(await moveTo(orderId, sale, { status: 'DONE', refundMethod: 'VISA' }), 400)
})

test('đổi hàng từ kho ghi sổ kho và trừ tồn', async () => {
  const ticketId = await createTicket(sale, await ticketJson(await createDeliveredOrder(member, cpu)))
  expectStatus(await moveTo(ticketId, sale, { status: 'CHECKING' }), 200)
  const stockBefore = await stockOf(cpu)
  const result = await moveTo(ticketId, sale, { status: 'DONE', resolution: 'REPLACED_FROM_STOCK', note: 'Doi moi' })
  expectStatus(result, 200)
  assert.equal(result.body.resolution, 'REPLACED_FROM_STOCK')
  assert.equal(await stockOf(cpu), stockBefore - 1)
  const movement = await db.findOne('SELECT * FROM stock_movement WHERE product_id = ? ORDER BY movement_id DESC LIMIT 1', [cpu.product_id])
  assert.ok(movement)
  assert.equal(movement.movement_type, 'WARRANTY_REPLACE')
  assert.equal(movement.quantity_change, -1)
  assert.equal(movement.ref_type, 'WARRANTY')
  assert.equal(movement.ref_id, ticketId)
})

test('đổi hàng từ kho thất bại khi hết hàng', async () => {
  const ticketId = await createTicket(sale, await ticketJson(await createDeliveredOrder(member, cpu)))
  expectStatus(await moveTo(ticketId, sale, { status: 'CHECKING' }), 200)
  await db.execute('UPDATE products SET quantity = 0 WHERE product_id = ?', [cpu.product_id])
  expectStatus(await moveTo(ticketId, sale, { status: 'DONE', resolution: 'REPLACED_FROM_STOCK' }), 409, 28010)
  assert.equal((await get('/api/admin/warranties/' + ticketId, admin)).body.status, 'CHECKING')
})

test('kỹ thuật viên chỉ làm được một số thao tác', async () => {
  const order = await createDeliveredOrder(member, cpu)
  const json = await ticketJson(order)
  expectStatus(await post('/api/admin/warranties', technician, json), 403)
  expectStatus(await get('/api/admin/warranties/lookup?keyword=' + order.order_code, technician), 403)
  const ticketId = await createTicket(sale, json)
  expectStatus(await get('/api/admin/warranties', technician), 200)
  expectStatus(await get('/api/admin/warranties/' + ticketId, technician), 200)
  expectStatus(await moveTo(ticketId, technician, { status: 'CHECKING' }), 200)
  expectStatus(await moveTo(ticketId, technician, { status: 'SENT_TO_VENDOR', supplierId: 1 }), 403, 28006)
  expectStatus(await moveTo(ticketId, technician, { status: 'DONE', resolution: 'REFUNDED', refundAmount: 100, note: 'x' }), 403)
  expectStatus(await moveTo(ticketId, technician, { status: 'DONE', resolution: 'REPAIRED' }), 400, 28007)
  const done = await moveTo(ticketId, technician, { status: 'DONE', resolution: 'REPAIRED', note: 'Thay tu' })
  expectStatus(done, 200)
  assert.equal(done.body.history[2].changedBy, 'User tech@test.com')
  expectStatus(await moveTo(ticketId, technician, { status: 'RETURNED' }), 403)
  expectStatus(await get('/api/admin/warranties', member), 403)
  expectStatus(await get('/api/admin/warranties/' + ticketId, member), 403)
})

test('khách chỉ xem được phiếu của đơn mình', async () => {
  const order = await createDeliveredOrder(member, cpu)
  const ticketId = await createTicket(sale, await ticketJson(order))
  expectStatus(await moveTo(ticketId, sale, { status: 'CHECKING', note: 'Ghi chu noi bo' }), 200)
  const url = '/api/orders/' + order.order_id + '/warranties'
  const result = await get(url, member)
  expectStatus(result, 200)
  assert.equal(result.body.length, 1)
  assert.equal(result.body[0].status, 'CHECKING')
  assert.equal(result.body[0].productName, 'Ryzen 5 7600')
  assert.equal(result.body[0].timeline.length, 2)
  assert.equal(result.body[0].timeline[1].status, 'CHECKING')
  assert.equal(result.body[0].timeline[1].note, undefined)
  expectStatus(await get(url, otherMember), 404)
  expectStatus(await get(url, admin), 403)
})

test('sản phẩm không có số tháng bảo hành', async () => {
  const order = await createDeliveredOrder(member, cable)
  const lookup = await get('/api/admin/warranties/lookup?keyword=' + order.order_code, admin)
  expectStatus(lookup, 200)
  assert.equal(lookup.body[0].warrantyMonths, null)
  assert.equal(lookup.body[0].warrantyUntil, null)
  assert.equal(lookup.body[0].inWarranty, null)
  const created = await post('/api/admin/warranties', sale, await ticketJson(order))
  expectStatus(created, 201)
  assert.equal(created.body.inWarranty, false)
  assert.equal(created.body.warrantyOverridden, false)
  const marked = await post('/api/admin/warranties', sale, { orderDetailId: await firstDetailId(order), issueDescription: 'Loi', inWarranty: true })
  expectStatus(marked, 201)
  assert.equal(marked.body.inWarranty, true)
})

async function upload(titles: string[], row: unknown[]) {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Data')
  sheet.addRow(titles)
  sheet.addRow(row)
  const form = new FormData()
  form.append('file', new Blob([await workbook.xlsx.writeBuffer()]), 'products.xlsx')
  return await send('POST', '/api/admin/products/import', admin, form)
}

async function warrantyMonthsOf(sku: string): Promise<number | null> {
  const product = await db.findOne('SELECT warranty_months FROM products WHERE sku = ?', [sku])
  assert.ok(product)
  return product.warranty_months
}

test('nhập Excel sản phẩm đọc cột bảo hành tùy chọn', async () => {
  expectStatus(await upload(NEW_TITLES, ['Ryzen 5 7600', 'CPU-001', 'CPU', 'AMD', '100', 4790000, 1, null, 'Có', 24]), 200)
  assert.equal(await warrantyMonthsOf('CPU-001'), 24)
  expectStatus(await upload(OLD_TITLES, ['Core i5', 'CPU-002', 'CPU', 'Intel', 'BX1', 4000000, 1, null, 'Có']), 200)
  assert.equal(await warrantyMonthsOf('CPU-002'), null)
  assert.equal(await warrantyMonthsOf('CPU-001'), 24)
  expectStatus(await upload(NEW_TITLES, ['Core i7', 'CPU-003', 'CPU', 'Intel', 'BX2', 6000000, 1, null, 'Có', -3]), 400)
  assert.equal(await db.findOne('SELECT 1 FROM products WHERE sku = ?', ['CPU-003']), null)

  const template = await get('/api/admin/products/import-template', admin)
  expectStatus(template, 200)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(template.raw as any)
  assert.equal(workbook.worksheets[0].getCell('J1').value, 'Bảo hành (tháng)')
  assert.notEqual(workbook.worksheets[0].getCell('J2').value, null)
})
