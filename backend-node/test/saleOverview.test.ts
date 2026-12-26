import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addDays, now, toDateTimeText } from '../src/utils/dates.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, get, useApi } from './helpers.ts'

useApi()

let admin: Row
let saleOne: Row
let saleTwo: Row
let member: Row
let cpu: Row
let quoteNumber = 0

beforeEach(async () => {
  quoteNumber = 0
  admin = await createUser('admin@test.com', 'ADMIN')
  saleOne = await createUser('sale1@test.com', 'SALE')
  saleTwo = await createUser('sale2@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
  cpu = await createProduct('Ryzen 5', 'CPU-R5', await createCategory('CPU'), 1000000, 100)
})

async function createStaffOrder(creator: Row | null, status: string, method: string, paymentStatus: string, days = 0): Promise<void> {
  const order = await createOrderWithStatus(member, cpu, 1, status)
  await db.execute('UPDATE orders SET payment_method = ?, payment_status = ?, created_at = ? WHERE order_id = ?', [
    method,
    paymentStatus,
    toDateTimeText(addDays(new Date(), days)),
    order.order_id,
  ])
  if (creator !== null) {
    await db.execute("UPDATE orders SET source = 'STAFF', created_by = ? WHERE order_id = ?", [creator.user_id, order.order_id])
  }
}

async function createQuote(creator: Row, status: string, days: number): Promise<void> {
  quoteNumber++
  await db.insert('quote', {
    quote_code: 'BG-TEST-' + quoteNumber,
    customer_name: 'Khach ' + quoteNumber,
    customer_phone: '0911111111',
    created_by: creator.user_id,
    status: status,
    valid_until: toDateTimeText(addDays(new Date(), days)),
    subtotal: 500000,
    created_at: now(),
  })
}

async function readOverview(query: string, user: Row): Promise<any> {
  const result = await get('/api/admin/overview?' + query, user)
  expectStatus(result, 200)
  return result.body
}

async function createSampleData(): Promise<void> {
  await createStaffOrder(saleOne, 'DELIVERED', 'CASH', 'UNPAID')
  await createStaffOrder(saleOne, 'READY', 'CASH', 'UNPAID')
  await createStaffOrder(saleTwo, 'READY', 'BANK_TRANSFER', 'PAID')
  await createStaffOrder(null, 'PENDING', 'VNPAY', 'PAID')
  await createQuote(saleOne, 'SENT', 5)
  await createQuote(saleOne, 'ORDERED', 5)
  await createQuote(saleOne, 'DRAFT', 5)
  await createQuote(saleTwo, 'SENT', 2)
}

test('sale chỉ thấy đơn và báo giá của mình', async () => {
  await createSampleData()
  const overview = await readOverview('period=7d', saleOne)
  assert.equal(overview.allStaff, false)
  assert.equal(overview.staffId, saleOne.user_id)
  assert.equal(overview.staffOptions.length, 0)
  assert.equal(overview.kpis.ordersCreated, 2)
  assert.equal(overview.kpis.ordersDelivered, 1)
  assert.equal(overview.kpis.revenue, 1000000)
  assert.equal(overview.kpis.quotesSent, 2)
  assert.equal(overview.kpis.quotesOrdered, 1)
  assert.equal(overview.followUpQuotes.length, 1)
  assert.equal(overview.followUpQuotes[0].quoteCode, 'BG-TEST-1')
  assert.equal(overview.ordersByStatus.READY, 1)
  assert.equal(overview.quotesByStatus.DRAFT, 1)
  assert.equal(overview.topProducts.length, 1)
  assert.equal(overview.topProducts[0].soldQuantity, 2)
  const ignoredFilter = await readOverview('period=7d&staffId=' + saleTwo.user_id, saleOne)
  assert.equal(ignoredFilter.staffId, saleOne.user_id)
  assert.equal(ignoredFilter.kpis.ordersCreated, 2)
})

test('admin thấy cả cửa hàng và lọc theo nhân viên', async () => {
  await createSampleData()
  const overview = await readOverview('period=30d', admin)
  assert.equal(overview.allStaff, true)
  assert.equal(overview.staffId, null)
  assert.equal(overview.staffOptions.length, 3)
  assert.equal(overview.kpis.ordersCreated, 4)
  assert.equal(overview.kpis.quotesSent, 3)
  assert.equal(overview.followUpQuotes.length, 2)
  assert.equal(overview.followUpQuotes[0].quoteCode, 'BG-TEST-4')
  const filtered = await readOverview('period=30d&staffId=' + saleTwo.user_id, admin)
  assert.equal(filtered.allStaff, false)
  assert.equal(filtered.kpis.ordersCreated, 1)
  assert.equal(filtered.kpis.quotesSent, 1)
  assert.equal(filtered.kpis.quotesOrdered, 0)
  assert.equal(filtered.followUpQuotes.length, 1)
  expectStatus(await get('/api/admin/overview?period=30d&staffId=9999', admin), 404, 26001)
})

test('tỷ lệ chốt là báo giá thành đơn trên báo giá đã gửi', async () => {
  await createQuote(saleOne, 'SENT', 3)
  await createQuote(saleOne, 'EXPIRED', -1)
  await createQuote(saleOne, 'ORDERED', 3)
  await createQuote(saleOne, 'DRAFT', 3)
  await createQuote(saleOne, 'CANCELLED', 3)
  const kpis = (await readOverview('period=this_month', saleOne)).kpis
  assert.equal(kpis.quotesSent, 3)
  assert.equal(kpis.quotesOrdered, 1)
  assert.equal(kpis.conversionRate, 33.3)
  const empty = (await readOverview('period=7d', saleTwo)).kpis
  assert.equal(empty.quotesSent, 0)
  assert.equal(empty.conversionRate, 0)
})

test('doanh thu theo quy tắc của dashboard', async () => {
  await createStaffOrder(saleOne, 'DELIVERED', 'CASH', 'UNPAID')
  await createStaffOrder(saleOne, 'DELIVERED', 'COD', 'UNPAID')
  await createStaffOrder(saleOne, 'READY', 'BANK_TRANSFER', 'PAID')
  await createStaffOrder(saleOne, 'READY', 'CASH', 'UNPAID')
  await createStaffOrder(saleOne, 'SHIPPING', 'COD', 'UNPAID')
  await createStaffOrder(saleOne, 'DELIVERED', 'CASH', 'UNPAID', -10)
  const overview = await readOverview('period=7d', saleOne)
  assert.equal(overview.kpis.revenue, 3000000)
  assert.equal(overview.kpis.revenueOrders, 3)
  assert.equal(overview.kpis.averageOrderValue, 1000000)
  assert.equal(overview.kpis.ordersCreated, 5)
  assert.equal(overview.revenueByDay.length, 7)
  assert.equal(overview.revenueByDay[6].revenue, 3000000)
  assert.equal(overview.revenueByDay[6].orderCount, 3)
  assert.equal(overview.previousKpis.revenue, 1000000)
  assert.equal(overview.previousKpis.ordersDelivered, 1)
})

test('tháng trước lấy trọn tháng', async () => {
  const overview = await readOverview('period=last_month', saleOne)
  assert.ok(overview.fromDate.endsWith('-01'))
  assert.ok(overview.revenueByDay.length >= 28 && overview.revenueByDay.length <= 31)
})

test('vai trò khác bị chặn và kỳ thống kê được kiểm tra', async () => {
  const technician = await createUser('tech@test.com', 'TECHNICIAN')
  expectStatus(await get('/api/admin/overview?period=7d', technician), 403)
  expectStatus(await get('/api/admin/overview?period=7d', member), 403)
  expectStatus(await get('/api/admin/overview?period=90d', saleOne), 400, 26000)
})

test('dashboard của admin', async () => {
  await createSampleData()
  expectStatus(await get('/api/admin/dashboard', saleOne), 403)
  expectStatus(await get('/api/admin/dashboard?days=0', admin), 400, 11000)
  expectStatus(await get('/api/admin/dashboard?days=1826', admin), 400, 11000)
  await db.execute('UPDATE products SET quantity = 3 WHERE product_id = ?', [cpu.product_id])
  const result = await get('/api/admin/dashboard?days=7', admin)
  expectStatus(result, 200)
  assert.equal(result.body.revenueByDay.length, 7)
  assert.equal(result.body.revenueByDay[6].revenue, 3000000)
  assert.equal(result.body.ordersByStatus.READY, 2)
  assert.equal(result.body.ordersByStatus.CANCELLED, 0)
  assert.deepEqual(result.body.totals, { totalRevenue: 3000000, totalOrders: 4, totalCustomers: 1, newCustomersInRange: 0 })
  assert.equal(result.body.topProducts[0].soldQuantity, 4)
  assert.equal(result.body.lowStockProducts[0].quantity, 3)
})
