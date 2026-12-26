import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addDays, toDateTimeText } from '../src/utils/dates.ts'
import {
  addPriceTier,
  createCategory,
  createOrderWithStatus,
  createProduct,
  createUser,
  db,
  expectStatus,
  findById,
  get,
  patch,
  post,
  stockOf,
  useApi,
  withQuote,
} from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let tech: Row
let member: Row
let cpu: Row
let ram: Row
let gpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  const category = await createCategory('Linh kien')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 100000, 5)
  await addPriceTier(cpu, 2, 90000)
  ram = await createProduct('RAM 16GB', 'RAM-001', category, 50000, 1)
  gpu = await createProduct('RTX 4060', 'GPU-001', category, 300000, 0)
})

function stockLine(product: Row, quantity: number, unitPrice: number) {
  return { lineType: 'STOCK', productId: product.product_id, quantity: quantity, unitPrice: unitPrice }
}

function customLine(quantity: number, unitPrice: number) {
  return { lineType: 'CUSTOM', name: 'Tan nuoc AIO 360', spec: 'ARGB, 3 quat', quantity: quantity, unitPrice: unitPrice }
}

function walkInOrder(lines: any[], needsAssembly: boolean, extra: Record<string, any> = {}) {
  return {
    customerName: 'Khach Vang Lai',
    customerPhone: '0987654321',
    paymentMethod: 'CASH',
    pickupAtStore: true,
    shippingFee: 0,
    depositAmount: 0,
    needsAssembly: needsAssembly,
    note: 'Khach den lay',
    ...extra,
    lines: lines,
  }
}

async function createCounterOrder(user: Row, order: Record<string, any>) {
  const result = await post('/api/admin/orders', user, await withQuote(order))
  expectStatus(result, 201)
  return result.body
}

async function listProcurements(query: string) {
  const result = await get('/api/admin/procurements' + query, sale)
  expectStatus(result, 200)
  return result.body
}

async function countMovements(product: Row, type: string): Promise<number> {
  const row = await db.findOne('SELECT COUNT(*) AS total FROM stock_movement WHERE product_id = ? AND movement_type = ?', [product.product_id, type])
  return row!.total
}

async function countOrders(): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM orders'))!.total
}

async function orderStatusInDb(orderId: number): Promise<string> {
  return (await findById('orders', 'order_id', orderId)).status
}

async function createSupplier(name: string): Promise<number> {
  const result = await post('/api/admin/suppliers', sale, { name: name, phone: '0911111111' })
  expectStatus(result, 201)
  return result.body.id
}

async function createQuoteId(): Promise<number> {
  const quote = {
    customerName: 'Tran Van B',
    customerPhone: '0987654321',
    lines: [{ lineType: 'STOCK', productId: cpu.product_id, quantity: 1, unitPrice: 99000 }],
  }
  const result = await post('/api/admin/quotes', sale, quote)
  expectStatus(result, 201)
  return result.body.id
}

test('đơn tại quầy phải có báo giá', async () => {
  expectStatus(await post('/api/admin/orders', sale, walkInOrder([stockLine(cpu, 1, 95000)], false)), 400, 31001)
})

test('đơn lấy dòng hàng từ báo giá, không lấy từ request', async () => {
  const order = await createCounterOrder(sale, {
    quoteId: await createQuoteId(),
    paymentMethod: 'CASH',
    pickupAtStore: true,
    customerName: 'Nguoi Khac',
    lines: [stockLine(cpu, 3, 1)],
  })
  assert.equal(order.customerName, 'Tran Van B')
  assert.equal(order.items.length, 1)
  assert.equal(order.items[0].quantity, 1)
  assert.equal(order.totalPrice, 100000)
})

test('báo giá không có số điện thoại thì không lên đơn được', async () => {
  const quoteId = await createQuoteId()
  await db.execute('UPDATE quote SET customer_phone = NULL WHERE quote_id = ?', [quoteId])
  expectStatus(await post('/api/admin/orders', sale, { quoteId: quoteId, paymentMethod: 'CASH', pickupAtStore: true }), 400, 4002)
  assert.equal(await countOrders(), 0)
  assert.equal((await findById('quote', 'quote_id', quoteId)).status, 'DRAFT')
})

test('nhận tại cửa hàng không có phí ship và không COD', async () => {
  const quoteId = await createQuoteId()
  const withFee = await post('/api/admin/orders', sale, { quoteId: quoteId, paymentMethod: 'CASH', pickupAtStore: true, shippingFee: 30000 })
  assert.equal(withFee.body.code, 31002)
  const cod = await post('/api/admin/orders', sale, { quoteId: quoteId, paymentMethod: 'COD', pickupAtStore: true })
  assert.equal(cod.body.code, 31002)
})

test('giao tận nơi không nhận tiền mặt và địa chỉ ngắn', async () => {
  const quoteId = await createQuoteId()
  const delivery = { quoteId: quoteId, paymentMethod: 'COD', pickupAtStore: false, shippingAddress: '12 Le Loi, Quan 1' }
  assert.equal((await post('/api/admin/orders', sale, { ...delivery, paymentMethod: 'CASH' })).body.code, 31002)
  assert.equal((await post('/api/admin/orders', sale, { ...delivery, shippingAddress: 'abc' })).body.code, 31000)
  assert.equal((await post('/api/admin/orders', sale, { ...delivery, shippingFee: 10000001 })).body.code, 31000)
  assert.equal(await countOrders(), 0)
})

test('chữ quá dài trả 400', async () => {
  expectStatus(await post('/api/admin/suppliers', sale, { name: 'n'.repeat(201) }), 400, 31000)
})

test('đơn đủ hàng bắt đầu ở READY', async () => {
  const order = await createCounterOrder(sale, walkInOrder([stockLine(cpu, 2, 95000)], false))

  assert.equal(order.status, 'READY')
  assert.equal(order.source, 'STAFF')
  assert.equal(order.paymentMethod, 'CASH')
  assert.equal(order.paymentStatus, 'UNPAID')
  assert.equal(order.customerName, 'Khach Vang Lai')
  assert.equal(order.customerPhone, '0987654321')
  assert.equal(order.pickupAtStore, true)
  assert.equal(order.needsAssembly, false)
  assert.equal(order.note, 'Khach den lay')
  assert.equal(order.createdByName, 'User sale@test.com')
  assert.equal(order.totalPrice, 190000)
  assert.equal(order.remaining, 190000)
  assert.equal(order.items.length, 1)
  const item = order.items[0]
  assert.equal(item.lineType, 'STOCK')
  assert.equal(item.fulfillment, 'RESERVED')
  assert.equal(item.name, 'Ryzen 5')
  assert.equal(item.price, 95000)
  assert.equal(order.history.length, 1)
  assert.equal(order.history[0].fromStatus, 'PENDING')
  assert.equal(order.history[0].toStatus, 'READY')
  assert.equal(order.history[0].note, 'Tạo đơn tại quầy')
  assert.equal(await stockOf(cpu), 3)
  assert.equal(await countMovements(cpu, 'SALE'), 1)

  const another = walkInOrder([stockLine(cpu, 1, 95000)], false)
  expectStatus(await post('/api/admin/orders', tech, another), 403)
  expectStatus(await post('/api/admin/orders', member, another), 403)
  expectStatus(await post('/api/admin/orders', sale, { ...another, paymentMethod: 'VNPAY' }), 400)
  const noAddress = await withQuote({
    customerName: 'An',
    customerPhone: '0987654321',
    paymentMethod: 'COD',
    pickupAtStore: false,
    lines: [stockLine(cpu, 1, 95000)],
  })
  expectStatus(await post('/api/admin/orders', sale, noAddress), 400, 23005)
  assert.equal(await stockOf(cpu), 3)
})

test('đơn cần lắp ráp bắt đầu ở WAITING_ASSEMBLY', async () => {
  const order = await createCounterOrder(sale, {
    customerId: member.user_id,
    paymentMethod: 'COD',
    pickupAtStore: false,
    shippingAddress: '5 Nguyen Hue',
    shippingFee: 30000,
    depositAmount: 100000,
    depositMethod: 'BANK_TRANSFER',
    needsAssembly: true,
    lines: [stockLine(cpu, 1, 100000), stockLine(ram, 1, 50000)],
  })

  assert.equal(order.status, 'WAITING_ASSEMBLY')
  assert.equal(order.customerName, 'User member@test.com')
  assert.equal(order.customerPhone, '0900000000')
  assert.equal(order.shippingAddress, '5 Nguyen Hue')
  assert.equal(order.totalPrice, 180000)
  assert.equal(order.depositAmount, 100000)
  assert.equal(order.remaining, 80000)
  assert.equal(await stockOf(cpu), 4)
  assert.equal(await stockOf(ram), 0)

  const mine = await get('/api/orders/' + order.orderId, member)
  expectStatus(mine, 200)
  assert.equal(mine.body.source, 'STAFF')
  assert.equal(mine.body.needsAssembly, true)

  const todo = await get('/api/admin/todo', sale)
  expectStatus(todo, 200)
  assert.equal(todo.body.assemblyQueue, 1)
  assert.equal(todo.body.webOrdersPending, 0)
  assert.equal(todo.body.ordersWaitingStock, 0)
  assert.equal(todo.body.procurementsOpen, 0)
  assert.equal(todo.body.ordersReady, 0)
  expectStatus(await get('/api/admin/todo', tech), 403)

  const tooMuchDeposit = await withQuote({
    customerId: member.user_id,
    paymentMethod: 'CASH',
    pickupAtStore: true,
    depositAmount: 999999,
    lines: [stockLine(cpu, 1, 100000)],
  })
  expectStatus(await post('/api/admin/orders', sale, tooMuchDeposit), 400, 23006)
})

test('thiếu hàng thì tách dòng cần đặt', async () => {
  const order = await createCounterOrder(sale, walkInOrder([stockLine(ram, 3, 50000)], false))
  assert.equal(order.status, 'WAITING_STOCK')
  assert.equal(order.totalPrice, 150000)
  assert.equal(order.items.length, 2)
  assert.equal(order.items[0].fulfillment, 'RESERVED')
  assert.equal(order.items[0].quantity, 1)
  assert.equal(order.items[1].fulfillment, 'TO_ORDER')
  assert.equal(order.items[1].quantity, 2)
  assert.equal(order.items[1].productId, ram.product_id)
  assert.equal(await stockOf(ram), 0)

  const second = await createCounterOrder(sale, walkInOrder([stockLine(ram, 2, 50000)], false))
  assert.equal(second.status, 'WAITING_STOCK')
  assert.equal(second.items.length, 1)
  assert.equal(second.items[0].fulfillment, 'TO_ORDER')
  assert.equal(await stockOf(ram), 0)
  assert.equal(await countMovements(ram, 'SALE'), 1)

  const page = await listProcurements('')
  assert.equal(page.totalElements, 2)
  const newest = page.items[0]
  assert.equal(newest.orderId, second.orderId)
  assert.equal(newest.quantity, 2)
  assert.equal(newest.status, 'NEED_ORDER')
  assert.equal(newest.name, 'RAM 16GB')
  assert.equal(newest.productId, ram.product_id)

  const filtered = await listProcurements('?orderId=' + order.orderId)
  assert.equal(filtered.totalElements, 1)
  assert.equal(filtered.items[0].quantity, 2)

  const todo = await get('/api/admin/todo', sale)
  assert.equal(todo.body.ordersWaitingStock, 2)
  assert.equal(todo.body.procurementsOpen, 2)
  expectStatus(await get('/api/admin/procurements', tech), 403)
})

test('dòng hàng ngoài luôn phải đặt', async () => {
  const order = await createCounterOrder(sale, walkInOrder([customLine(1, 2500000)], false))
  assert.equal(order.status, 'WAITING_STOCK')
  const item = order.items[0]
  assert.equal(item.lineType, 'CUSTOM')
  assert.equal(item.fulfillment, 'TO_ORDER')
  assert.equal(item.productId, null)
  assert.equal(item.name, 'Tan nuoc AIO 360')
  assert.equal(item.productName, 'Tan nuoc AIO 360')
  assert.equal(item.spec, 'ARGB, 3 quat')
  assert.equal(item.lineTotal, 2500000)

  const page = await listProcurements('?status=NEED_ORDER')
  assert.equal(page.totalElements, 1)
  assert.equal(page.items[0].productId, null)
  assert.equal(page.items[0].name, 'Tan nuoc AIO 360')

  const detail = await get('/api/admin/orders/' + order.orderId, admin)
  expectStatus(detail, 200)
  assert.equal(detail.body.items[0].name, 'Tan nuoc AIO 360')
  const found = await get('/api/admin/orders?keyword=0987654321', sale)
  expectStatus(found, 200)
  assert.equal(found.body.items[0].source, 'STAFF')
  assert.equal(found.body.items[0].customerName, 'Khach Vang Lai')

  const withMember = await createCounterOrder(sale, {
    customerId: member.user_id,
    paymentMethod: 'BANK_TRANSFER',
    pickupAtStore: true,
    lines: [customLine(2, 100)],
  })
  const mine = await get('/api/orders/' + withMember.orderId, member)
  expectStatus(mine, 200)
  assert.equal(mine.body.items[0].name, 'Tan nuoc AIO 360')
  assert.equal(mine.body.items[0].lineType, 'CUSTOM')
})

test('hàng về đủ thì đơn đi tiếp', async () => {
  const order = await createCounterOrder(sale, walkInOrder([stockLine(ram, 3, 50000), customLine(1, 2500000)], true))
  const orderId = order.orderId
  assert.equal(order.status, 'WAITING_STOCK')

  const page = await listProcurements('?orderId=' + orderId)
  assert.equal(page.totalElements, 2)
  const customUrl = '/api/admin/procurements/' + page.items[0].id
  const ramUrl = '/api/admin/procurements/' + page.items[1].id

  const edited = await patch(ramUrl, sale, { status: 'ORDERED', purchasePrice: 40000, expectedDate: '2026-12-05', note: 'Da dat' })
  expectStatus(edited, 200)
  assert.equal(edited.body.status, 'ORDERED')
  assert.equal(edited.body.expectedDate, '2026-12-05')
  assert.equal(edited.body.updatedByName, 'User sale@test.com')
  expectStatus(await patch(ramUrl, sale, { status: 'ARRIVED' }), 400, 23012)
  expectStatus(await patch(ramUrl, sale, { purchasePrice: -1 }), 400, 23013)

  const arrived = await post(ramUrl + '/arrive', sale)
  expectStatus(arrived, 200)
  assert.equal(arrived.body.status, 'ARRIVED')
  assert.equal(await orderStatusInDb(orderId), 'WAITING_STOCK')
  assert.equal(await stockOf(ram), 0)
  expectStatus(await post(ramUrl + '/arrive', sale), 409, 23011)

  expectStatus(await post(customUrl + '/arrive', admin), 200)
  assert.equal(await orderStatusInDb(orderId), 'WAITING_ASSEMBLY')

  const detail = (await get('/api/admin/orders/' + orderId, sale)).body
  assert.equal(detail.status, 'WAITING_ASSEMBLY')
  assert.equal(detail.items[0].fulfillment, 'RESERVED')
  assert.equal(detail.items[1].fulfillment, 'ARRIVED')
  assert.equal(detail.items[2].fulfillment, 'ARRIVED')
  const last = detail.history[detail.history.length - 1]
  assert.equal(last.fromStatus, 'WAITING_STOCK')
  assert.equal(last.toStatus, 'WAITING_ASSEMBLY')

  assert.equal((await listProcurements('')).totalElements, 0)
  assert.equal((await listProcurements('?status=ARRIVED')).totalElements, 2)

  const plain = await createCounterOrder(sale, walkInOrder([stockLine(gpu, 1, 300000)], false))
  const plainItems = await listProcurements('?orderId=' + plain.orderId)
  expectStatus(await post('/api/admin/procurements/' + plainItems.items[0].id + '/arrive', sale), 200)
  assert.equal(await orderStatusInDb(plain.orderId), 'READY')
})

test('hàng về sinh phiếu nhập hoàn tất', async () => {
  const supplierId = await createSupplier('NCC Phong Vu')
  const order = await createCounterOrder(sale, walkInOrder([stockLine(gpu, 2, 300000)], false))
  const orderId = order.orderId
  const itemId = (await listProcurements('?orderId=' + orderId)).items[0].id

  const edited = await patch('/api/admin/procurements/' + itemId, sale, { supplierId: supplierId, purchasePrice: 250000, status: 'ASKED' })
  expectStatus(edited, 200)
  assert.equal(edited.body.supplierName, 'NCC Phong Vu')
  assert.equal((await listProcurements('?supplierId=' + supplierId)).totalElements, 1)

  const arrived = await post('/api/admin/procurements/' + itemId + '/arrive', sale)
  expectStatus(arrived, 200)
  assert.ok(arrived.body.receiptCode)

  const receipts = await db.findAll('SELECT * FROM stock_receipt WHERE order_id = ?', [orderId])
  assert.equal(receipts.length, 1)
  assert.equal(receipts[0].status, 'COMPLETED')
  assert.equal(receipts[0].total_cost, 500000)
  assert.equal(receipts[0].supplier_id, supplierId)
  const lines = await db.findAll('SELECT * FROM stock_receipt_line WHERE receipt_id = ?', [receipts[0].receipt_id])
  assert.equal(lines.length, 1)
  assert.equal(lines[0].quantity, 2)

  assert.equal(await countMovements(gpu, 'RECEIPT'), 1)
  assert.equal(await countMovements(gpu, 'SALE'), 1)
  assert.equal(await stockOf(gpu), 0)
  assert.equal(await orderStatusInDb(orderId), 'READY')
})

test('hủy đơn tại quầy chỉ trả lại hàng đã giữ', async () => {
  const lines = [stockLine(ram, 3, 50000), stockLine(gpu, 1, 300000), customLine(1, 1000)]
  const order = await createCounterOrder(sale, walkInOrder(lines, false))
  const orderId = order.orderId
  assert.equal(await stockOf(ram), 0)

  const page = await listProcurements('?orderId=' + orderId)
  assert.equal(page.totalElements, 3)
  const gpuItem = page.items.find((item: any) => item.name === 'RTX 4060')
  expectStatus(await post('/api/admin/procurements/' + gpuItem.id + '/arrive', sale), 200)
  assert.equal(await stockOf(gpu), 0)

  const result = await patch('/api/admin/orders/' + orderId + '/status', sale, { status: 'CANCELLED', note: 'Khach doi y' })
  expectStatus(result, 200)
  assert.equal(result.body.status, 'CANCELLED')
  assert.equal(await stockOf(ram), 1)
  assert.equal(await stockOf(gpu), 1)
  assert.equal(await countMovements(ram, 'ORDER_CANCEL_RETURN'), 1)
  assert.equal(await countMovements(gpu, 'ORDER_CANCEL_RETURN'), 1)

  const cancelled = await listProcurements('?status=CANCELLED')
  assert.equal(cancelled.totalElements, 2)
  assert.equal((await listProcurements('?status=ARRIVED')).totalElements, 1)
  assert.equal((await listProcurements('')).totalElements, 0)
  expectStatus(await post('/api/admin/procurements/' + cancelled.items[0].id + '/arrive', sale), 409)
})

test('khách không tự hủy được đơn tại quầy', async () => {
  const order = await createCounterOrder(sale, {
    customerId: member.user_id,
    paymentMethod: 'CASH',
    pickupAtStore: true,
    lines: [stockLine(cpu, 1, 100000)],
  })
  await db.execute("UPDATE orders SET status = 'PENDING' WHERE order_id = ?", [order.orderId])
  expectStatus(await patch('/api/orders/' + order.orderId + '/cancel', member), 400, 4004)
  assert.equal(await orderStatusInDb(order.orderId), 'PENDING')
  assert.equal(await stockOf(cpu), 4)

  const mine = await get('/api/orders', member)
  expectStatus(mine, 200)
  assert.equal(mine.body.items[0].orderId, order.orderId)
})

test('job hết hạn bỏ qua đơn tại quầy', async () => {
  const staffOrder = await createCounterOrder(sale, {
    customerName: 'Khach',
    customerPhone: '0987654321',
    paymentMethod: 'BANK_TRANSFER',
    pickupAtStore: true,
    lines: [stockLine(cpu, 1, 100000)],
  })
  const webOrder = await createOrderWithStatus(member, ram, 1, 'PENDING')
  const old = toDateTimeText(addDays(new Date(), -3))
  await db.execute("UPDATE orders SET payment_method = 'BANK_TRANSFER' WHERE order_id = ?", [webOrder.order_id])
  await db.execute("UPDATE orders SET status = 'PENDING', created_at = ? WHERE order_id = ?", [old, staffOrder.orderId])
  await db.execute('UPDATE orders SET created_at = ? WHERE order_id = ?', [old, webOrder.order_id])

  const { cancelExpiredOrders } = await import('../src/jobs.ts')
  await cancelExpiredOrders()

  assert.equal(await orderStatusInDb(staffOrder.orderId), 'PENDING')
  assert.equal(await orderStatusInDb(webOrder.order_id), 'CANCELLED')
})

test('lên đơn từ báo giá thì báo giá chuyển ORDERED', async () => {
  const quoteId = await createQuoteId()
  const order = await createCounterOrder(sale, walkInOrder([stockLine(cpu, 1, 99000)], false, { quoteId: quoteId }))
  assert.equal(order.quoteId, quoteId)
  assert.ok(order.quoteCode.startsWith('BG'))
  const quote = await get('/api/admin/quotes/' + quoteId, sale)
  expectStatus(quote, 200)
  assert.equal(quote.body.status, 'ORDERED')
})

test('không lên đơn từ báo giá đã lên đơn hoặc hết hạn', async () => {
  const quoteId = await createQuoteId()
  const order = walkInOrder([stockLine(cpu, 1, 99000)], false, { quoteId: quoteId })
  await createCounterOrder(sale, order)
  assert.equal(await stockOf(cpu), 4)
  expectStatus(await post('/api/admin/orders', sale, order), 409, 22007)
  assert.equal(await stockOf(cpu), 4)

  const expiredId = await createQuoteId()
  await db.execute('UPDATE quote SET valid_until = ? WHERE quote_id = ?', [toDateTimeText(addDays(new Date(), -1)), expiredId])
  expectStatus(await post('/api/admin/orders', sale, { ...order, quoteId: expiredId }), 409, 22007)
  assert.equal(await stockOf(cpu), 4)
  assert.equal(await countOrders(), 1)
})

test('chỉ sửa được một số trường của đơn tại quầy', async () => {
  const order = await createCounterOrder(sale, walkInOrder([stockLine(cpu, 2, 100000)], false))
  const url = '/api/admin/orders/' + order.orderId

  const edited = await patch(url, sale, {
    depositAmount: 50000,
    note: 'Da coc',
    paymentMethod: 'BANK_TRANSFER',
    pickupAtStore: false,
    shippingAddress: '9 Tran Hung Dao',
    totalPrice: 1,
    status: 'DELIVERED',
    customerName: 'Doi Ten',
  })
  expectStatus(edited, 200)
  assert.equal(edited.body.depositAmount, 50000)
  assert.equal(edited.body.remaining, 150000)
  assert.equal(edited.body.note, 'Da coc')
  assert.equal(edited.body.paymentMethod, 'BANK_TRANSFER')
  assert.equal(edited.body.pickupAtStore, false)
  assert.equal(edited.body.shippingAddress, '9 Tran Hung Dao')
  assert.equal(edited.body.totalPrice, 200000)
  assert.equal(edited.body.status, 'READY')
  assert.equal(edited.body.customerName, 'Khach Vang Lai')

  const assembly = await patch(url, sale, { needsAssembly: true })
  expectStatus(assembly, 200)
  assert.equal(assembly.body.needsAssembly, true)
  assert.equal(assembly.body.status, 'WAITING_ASSEMBLY')

  expectStatus(await patch(url, sale, { paymentMethod: 'VNPAY' }), 400, 23004)
  expectStatus(await patch(url, sale, { depositAmount: -5 }), 400, 23006)
  expectStatus(await patch(url, tech, { note: 'x' }), 403)

  const paid = await patch(url + '/payment', sale, { paymentStatus: 'PAID' })
  expectStatus(paid, 200)
  assert.equal(paid.body.remaining, 0)

  const webOrder = await createOrderWithStatus(member, ram, 1, 'PENDING')
  expectStatus(await patch('/api/admin/orders/' + webOrder.order_id, sale, { note: 'x' }), 400, 23007)
})

test('tìm khách chỉ trả về thành viên', async () => {
  await createUser('nguyen.an@test.com', 'MEMBER')
  const found = await get('/api/admin/customers?keyword=test.com', sale)
  expectStatus(found, 200)
  assert.equal(found.body.length, 2)
  assert.equal(found.body[0].email, 'nguyen.an@test.com')
  assert.equal(found.body[0].name, 'User nguyen.an@test.com')
  assert.equal(found.body[0].phone, '0900000000')
  assert.equal(found.body[1].id, member.user_id)
  const none = await get('/api/admin/customers?keyword=sale', admin)
  expectStatus(none, 200)
  assert.equal(none.body.length, 0)
  expectStatus(await get('/api/admin/customers?keyword=a', tech), 403)
})

test('thống kê tính đơn tiền mặt đã giao', async () => {
  const order = await createCounterOrder(sale, walkInOrder([stockLine(cpu, 1, 120000)], false))
  const before = await get('/api/admin/dashboard', admin)
  expectStatus(before, 200)
  assert.equal(before.body.totals.totalRevenue, 0)
  expectStatus(await patch('/api/admin/orders/' + order.orderId + '/status', sale, { status: 'DELIVERED' }), 200)
  const later = await get('/api/admin/dashboard', admin)
  expectStatus(later, 200)
  assert.equal(later.body.totals.totalRevenue, 120000)
})
