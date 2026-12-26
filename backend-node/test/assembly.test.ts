import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, db, expectStatus, findById, get, post, stockOf, useApi, withQuote } from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let tech: Row
let tech2: Row
let member: Row
let cpu: Row
let ram: Row
let gpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  tech2 = await createUser('tech2@test.com', 'TECHNICIAN')
  member = await createUser('member@test.com', 'MEMBER')
  const category = await createCategory('Linh kien')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 100000, 5)
  ram = await createProduct('RAM 16GB', 'RAM-001', category, 50000, 5)
  gpu = await createProduct('RTX 4060', 'GPU-001', category, 300000, 0)
})

function stockLine(product: Row, quantity: number) {
  return { lineType: 'STOCK', productId: product.product_id, quantity: quantity, spec: 'Spec ' + product.sku }
}

async function createOrder(lines: any[], needsAssembly: boolean): Promise<number> {
  const order = await withQuote({
    customerName: 'Khach Lap May',
    customerPhone: '0987654321',
    paymentMethod: 'CASH',
    pickupAtStore: true,
    shippingFee: 0,
    depositAmount: 0,
    needsAssembly: needsAssembly,
    lines: lines,
  })
  const result = await post('/api/admin/orders', sale, order)
  expectStatus(result, 201)
  return result.body.orderId
}

function jobUrl(orderId: number, action: string): string {
  return '/api/tech/jobs/' + orderId + '/' + action
}

async function orderStatusInDb(orderId: number): Promise<string> {
  return (await findById('orders', 'order_id', orderId)).status
}

async function countHistory(orderId: number): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM order_status_history WHERE order_id = ?', [orderId]))!.total
}

async function countMovements(product: Row): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM stock_movement WHERE product_id = ?', [product.product_id]))!.total
}

async function listJobs(user: Row): Promise<any[]> {
  const result = await get('/api/tech/jobs', user)
  expectStatus(result, 200)
  return result.body
}

function findJob(jobs: any[], orderId: number): any {
  return jobs.find((job) => job.orderId === orderId)
}

async function firstDetailId(orderId: number): Promise<number> {
  return (await db.findOne('SELECT * FROM order_detail WHERE order_id = ? ORDER BY order_detail_id ASC', [orderId]))!.order_detail_id
}

async function claimAndStart(orderId: number): Promise<void> {
  expectStatus(await post(jobUrl(orderId, 'claim'), tech), 200)
  expectStatus(await post(jobUrl(orderId, 'start'), tech), 200)
}

test('thợ chỉ thấy việc lắp ráp và không thấy giá', async () => {
  const assemblyOrder = await createOrder([stockLine(cpu, 1), stockLine(ram, 2)], true)
  const plainOrder = await createOrder([stockLine(cpu, 1)], false)
  const waitingStockOrder = await createOrder([stockLine(gpu, 1)], true)

  const result = await get('/api/tech/jobs', tech)
  expectStatus(result, 200)
  const jobs = result.body
  assert.equal(jobs.length, 1)
  const job = jobs[0]
  assert.equal(job.orderId, assemblyOrder)
  assert.equal(job.status, 'WAITING_ASSEMBLY')
  assert.equal(job.customerName, 'Khach Lap May')
  assert.equal(job.assignedTechnicianId, null)
  assert.ok(job.orderCode)
  assert.ok(job.createdAt)
  assert.equal(job.lines.length, 2)
  const line = job.lines[0]
  assert.equal(line.name, 'Ryzen 5')
  assert.equal(line.spec, 'Spec CPU-001')
  assert.equal(line.quantity, 1)
  assert.equal(line.lineType, 'STOCK')
  assert.equal(line.fulfillment, 'RESERVED')
  assert.ok(line.orderDetailId > 0)
  const text = result.raw.toString('utf8').toLowerCase()
  assert.ok(!text.includes('price'))
  assert.ok(!text.includes('total'))
  assert.equal(findJob(jobs, plainOrder), undefined)
  assert.equal(findJob(jobs, waitingStockOrder), undefined)

  expectStatus(await get('/api/tech/jobs', member), 403)
  expectStatus(await get('/api/tech/jobs', null), 401)
  assert.equal((await listJobs(admin)).length, 1)
})

test('mỗi việc chỉ nhận một lần', async () => {
  const orderId = await createOrder([stockLine(cpu, 1)], true)
  const claimed = await post(jobUrl(orderId, 'claim'), tech)
  expectStatus(claimed, 200)
  assert.equal(claimed.body.assignedTechnicianId, tech.user_id)
  assert.equal(claimed.body.assignedTechnicianName, 'User tech@test.com')
  assert.equal(claimed.body.status, 'WAITING_ASSEMBLY')

  expectStatus(await post(jobUrl(orderId, 'claim'), tech2), 409)
  expectStatus(await post(jobUrl(orderId, 'claim'), tech), 409)
  expectStatus(await post(jobUrl(99999, 'claim'), tech), 404)
  expectStatus(await post(jobUrl(orderId, 'claim'), member), 403)

  const plainOrder = await createOrder([stockLine(cpu, 1)], false)
  expectStatus(await post(jobUrl(plainOrder, 'claim'), tech), 409)
})

test('bắt đầu rồi lắp xong thì đơn READY', async () => {
  const orderId = await createOrder([stockLine(cpu, 1)], true)
  const historyBefore = await countHistory(orderId)

  expectStatus(await post(jobUrl(orderId, 'start'), tech), 403)
  expectStatus(await post(jobUrl(orderId, 'claim'), tech), 200)
  expectStatus(await post(jobUrl(orderId, 'start'), tech2), 403)
  expectStatus(await post(jobUrl(orderId, 'finish'), tech, { note: 'Xong' }), 409)

  const started = await post(jobUrl(orderId, 'start'), tech)
  expectStatus(started, 200)
  assert.equal(started.body.status, 'ASSEMBLING')
  assert.notEqual(started.body.assemblyStartedAt, null)
  expectStatus(await post(jobUrl(orderId, 'start'), tech), 409)

  const finished = await post(jobUrl(orderId, 'finish'), tech, { note: 'Da lap va test 2 tieng' })
  expectStatus(finished, 200)
  assert.equal(finished.body.status, 'READY')
  assert.equal(finished.body.assemblyNote, 'Da lap va test 2 tieng')
  assert.notEqual(finished.body.assemblyFinishedAt, null)

  assert.equal(await orderStatusInDb(orderId), 'READY')
  assert.equal(await countHistory(orderId), historyBefore + 2)
  assert.equal((await listJobs(tech)).length, 0)
})

test('lắp xong phải có ghi chú', async () => {
  const orderId = await createOrder([stockLine(cpu, 1)], true)
  await claimAndStart(orderId)
  expectStatus(await post(jobUrl(orderId, 'finish'), tech, { note: '   ' }), 400)
  expectStatus(await post(jobUrl(orderId, 'finish'), tech, {}), 400)
  expectStatus(await post(jobUrl(orderId, 'finish'), tech), 400)
  assert.equal(await orderStatusInDb(orderId), 'ASSEMBLING')

  expectStatus(await post(jobUrl(orderId, 'finish'), admin, { note: 'Admin xac nhan' }), 403)
  assert.equal(await orderStatusInDb(orderId), 'ASSEMBLING')
  expectStatus(await post(jobUrl(orderId, 'finish'), tech, { note: 'Tho xac nhan' }), 200)
  assert.equal(await orderStatusInDb(orderId), 'READY')
})

test('báo lỗi linh kiện tạo dòng thay thế và không đổi tồn kho', async () => {
  const orderId = await createOrder([stockLine(cpu, 2)], true)
  assert.equal(await stockOf(cpu), 3)
  const movementsBefore = await countMovements(cpu)
  await claimAndStart(orderId)
  const detailId = await firstDetailId(orderId)
  const url = jobUrl(orderId, 'report-issue')

  expectStatus(await post(url, tech), 400, 24004)
  expectStatus(await post(url, tech, { orderDetailId: detailId, quantity: 3, note: 'Loi' }), 400)
  expectStatus(await post(url, tech, { orderDetailId: detailId, quantity: 1, note: ' ' }), 400)
  expectStatus(await post(url, tech2, { orderDetailId: detailId, quantity: 1, note: 'Loi' }), 403)

  const result = await post(url, tech, { orderDetailId: detailId, quantity: 1, note: 'CPU chet chan' })
  expectStatus(result, 200)
  const job = result.body
  assert.equal(job.status, 'WAITING_STOCK')
  assert.equal(job.assignedTechnicianId, tech.user_id)
  assert.equal(job.lines.length, 2)
  const replacement = job.lines[1]
  assert.equal(replacement.name, 'Ryzen 5')
  assert.equal(replacement.spec, 'Spec CPU-001')
  assert.equal(replacement.quantity, 1)
  assert.equal(replacement.lineType, 'STOCK')
  assert.equal(replacement.fulfillment, 'TO_ORDER')

  const saved = await findById('order_detail', 'order_detail_id', replacement.orderDetailId)
  assert.equal(saved.price, 0)
  assert.equal(saved.product_id, cpu.product_id)
  assert.equal(await stockOf(cpu), 3)
  assert.equal(await countMovements(cpu), movementsBefore)
  assert.equal(await orderStatusInDb(orderId), 'WAITING_STOCK')

  const procurements = await get('/api/admin/procurements?orderId=' + orderId, sale)
  expectStatus(procurements, 200)
  assert.equal(procurements.body.items.length, 1)
  assert.equal(procurements.body.items[0].status, 'NEED_ORDER')
  assert.equal(procurements.body.items[0].quantity, 1)
  assert.ok(findJob(await listJobs(tech), orderId))

  const history = await db.findAll(
    "SELECT * FROM order_status_history WHERE order_id = ? AND to_status = 'WAITING_STOCK' AND note LIKE '%CPU chet chan%'",
    [orderId],
  )
  assert.equal(history.length, 1)
})

test('hàng thay về thì đơn quay lại chờ lắp với thợ cũ', async () => {
  const orderId = await createOrder([stockLine(cpu, 1)], true)
  await claimAndStart(orderId)
  const issue = { orderDetailId: await firstDetailId(orderId), quantity: 1, note: 'CPU chet chan' }
  expectStatus(await post(jobUrl(orderId, 'report-issue'), tech, issue), 200)
  const stockBefore = await stockOf(cpu)

  const procurements = await get('/api/admin/procurements?orderId=' + orderId, sale)
  expectStatus(await post('/api/admin/procurements/' + procurements.body.items[0].id + '/arrive', sale), 200)

  assert.equal(await orderStatusInDb(orderId), 'WAITING_ASSEMBLY')
  assert.equal(await stockOf(cpu), stockBefore)
  const job = findJob(await listJobs(tech), orderId)
  assert.ok(job)
  assert.equal(job.status, 'WAITING_ASSEMBLY')
  assert.equal(job.assignedTechnicianId, tech.user_id)
  assert.equal(job.lines[1].fulfillment, 'ARRIVED')

  expectStatus(await post(jobUrl(orderId, 'claim'), tech2), 409)
  expectStatus(await post(jobUrl(orderId, 'start'), tech), 200)
  assert.equal(await orderStatusInDb(orderId), 'ASSEMBLING')
})

test('sale xem được nhưng không nhận việc', async () => {
  const orderId = await createOrder([stockLine(cpu, 1)], true)
  assert.equal((await listJobs(sale)).length, 1)
  expectStatus(await post(jobUrl(orderId, 'claim'), sale), 403)
  expectStatus(await post(jobUrl(orderId, 'start'), sale), 403)
  expectStatus(await post(jobUrl(orderId, 'finish'), sale, { note: 'x' }), 403)

  assert.equal((await listJobs(admin)).length, 1)
  expectStatus(await post(jobUrl(orderId, 'claim'), admin), 403)
  assert.equal((await listJobs(admin))[0].assignedTechnicianId, null)
  assert.equal(await orderStatusInDb(orderId), 'WAITING_ASSEMBLY')
})
