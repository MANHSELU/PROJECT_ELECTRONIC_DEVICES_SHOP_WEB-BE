import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { today } from '../src/utils/dates.ts'
import {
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
} from './helpers.ts'

const { createCompletedForOrderArrival } = await import('../src/services/stockReceiptService.ts')

useApi()

const URL = '/api/admin/stock-receipts'
let admin: Row
let sale: Row
let tech: Row
let category: Row
let cpu: Row
let ram: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  category = await createCategory('CPU')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 3000000, 5)
  ram = await createProduct('RAM 16GB', 'RAM-001', category, 1000000, 2)
})

async function createSupplier(user: Row, name: string): Promise<number> {
  const result = await post('/api/admin/suppliers', user, { name: name, phone: '0901111222', zalo: 'zalo-' + name, note: 'Giao nhanh' })
  expectStatus(result, 201)
  return result.body.id
}

function productLine(product: Row, quantity: number, purchasePrice: number) {
  return { productId: product.product_id, quantity: quantity, purchasePrice: purchasePrice }
}

async function createDraftReceipt(user: Row, lines: any[]): Promise<number> {
  const result = await post(URL, user, { note: 'Nhap hang', lines: lines })
  expectStatus(result, 201)
  return result.body.id
}

async function movementsOf(productId: number): Promise<Row[]> {
  return await db.findAll('SELECT * FROM stock_movement WHERE product_id = ? ORDER BY movement_id DESC', [productId])
}

test('hoàn tất phiếu nhập cộng kho và ghi thẻ kho', async () => {
  const supplierId = await createSupplier(sale, 'NCC A')
  const created = await post(URL, sale, { supplierId: supplierId, note: 'Nhap', lines: [productLine(cpu, 3, 2500000), productLine(ram, 4, 800000)] })
  expectStatus(created, 201)
  assert.equal(created.body.status, 'DRAFT')
  assert.equal(created.body.supplierName, 'NCC A')
  assert.equal(created.body.lines.length, 2)
  const receiptId = created.body.id
  const prefix = 'PN' + today().replaceAll('-', '') + '-'
  assert.equal(created.body.receiptCode, prefix + '0001')
  assert.equal(created.body.totalCost, 10700000)
  assert.equal(await stockOf(cpu), 5)

  const completed = await post(URL + '/' + receiptId + '/complete', sale)
  expectStatus(completed, 200)
  assert.equal(completed.body.status, 'COMPLETED')
  assert.equal(await stockOf(cpu), 8)
  assert.equal(await stockOf(ram), 6)
  const movements = await movementsOf(cpu.product_id)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'RECEIPT')
  assert.equal(movements[0].quantity_change, 3)
  assert.equal(movements[0].quantity_after, 8)
  assert.equal(movements[0].ref_type, 'RECEIPT')
  assert.equal(movements[0].ref_id, receiptId)
  assert.equal((await movementsOf(ram.product_id)).length, 1)

  expectStatus(await post(URL + '/' + receiptId + '/complete', sale), 400)
  assert.equal(await stockOf(cpu), 8)

  const secondId = await createDraftReceipt(admin, [productLine(cpu, 1, 2500000)])
  const second = await get(URL + '/' + secondId, admin)
  expectStatus(second, 200)
  assert.equal(second.body.receiptCode, prefix + '0002')

  const done = await get(URL + '?status=COMPLETED', sale)
  expectStatus(done, 200)
  assert.equal(done.body.items.length, 1)
  assert.equal(done.body.items[0].id, receiptId)
  const bySupplier = await get(URL + '?supplierId=' + supplierId, sale)
  expectStatus(bySupplier, 200)
  assert.equal(bySupplier.body.totalElements, 1)
  const all = await get(URL, sale)
  expectStatus(all, 200)
  assert.equal(all.body.totalElements, 2)
  assert.equal(all.body.items[0].id, secondId)
  const byDate = await get(URL + '?fromDate=' + today() + '&toDate=' + today(), sale)
  assert.equal(byDate.body.totalElements, 2)
})

test('dòng hàng mới tạo sản phẩm ẩn', async () => {
  const receiptId = await createDraftReceipt(sale, [
    {
      newProductName: 'Card GT 9999',
      newProductSku: 'VGA-NEW-1',
      newProductCategoryId: category.category_id,
      plannedSalePrice: 9000000,
      quantity: 2,
      purchasePrice: 7000000,
    },
  ])
  const before = (await db.findAll('SELECT product_id FROM products')).length
  const completed = await post(URL + '/' + receiptId + '/complete', sale)
  expectStatus(completed, 200)
  assert.equal((await db.findAll('SELECT product_id FROM products')).length, before + 1)

  const created = await findById('products', 'product_id', completed.body.lines[0].productId)
  assert.equal(created.product_name, 'Card GT 9999')
  assert.equal(created.sku, 'VGA-NEW-1')
  assert.equal(created.is_active, false)
  assert.equal(created.quantity, 2)
  assert.equal(created.product_price, 9000000)
  assert.equal(created.category_id, category.category_id)
  const movements = await movementsOf(created.product_id)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'RECEIPT')
  assert.equal(movements[0].quantity_change, 2)
})

test('không sửa được phiếu đã hoàn tất', async () => {
  const receiptId = await createDraftReceipt(sale, [productLine(cpu, 1, 2500000)])
  const url = URL + '/' + receiptId
  const edited = await patch(url, sale, { note: 'Sua lai', lines: [productLine(cpu, 2, 2400000)] })
  expectStatus(edited, 200)
  assert.equal(edited.body.note, 'Sua lai')
  assert.equal(edited.body.lines.length, 1)
  assert.equal(edited.body.lines[0].quantity, 2)

  expectStatus(await post(url + '/complete', sale), 200)
  assert.equal(await stockOf(cpu), 7)
  expectStatus(await patch(url, admin, { note: 'Sua nua', lines: [productLine(cpu, 9, 2400000)] }), 400)
  const receipt = await get(url, admin)
  assert.equal(receipt.body.note, 'Sua lai')
  assert.equal(receipt.body.lines[0].quantity, 2)
  assert.equal(await stockOf(cpu), 7)
})

test('sale không hủy được phiếu đã hoàn tất', async () => {
  const draftId = await createDraftReceipt(sale, [productLine(cpu, 1, 2500000)])
  const cancelledDraft = await post(URL + '/' + draftId + '/cancel', sale)
  expectStatus(cancelledDraft, 200)
  assert.equal(cancelledDraft.body.status, 'CANCELLED')
  expectStatus(await post(URL + '/' + draftId + '/complete', sale), 400)

  const receiptId = await createDraftReceipt(sale, [productLine(cpu, 3, 2500000)])
  expectStatus(await post(URL + '/' + receiptId + '/complete', sale), 200)
  assert.equal(await stockOf(cpu), 8)
  expectStatus(await post(URL + '/' + receiptId + '/cancel', sale), 403)
  assert.equal(await stockOf(cpu), 8)

  const cancelled = await post(URL + '/' + receiptId + '/cancel', admin)
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.status, 'CANCELLED')
  assert.equal(await stockOf(cpu), 5)
  const movements = await movementsOf(cpu.product_id)
  assert.equal(movements.length, 2)
  assert.equal(movements[0].movement_type, 'RECEIPT_CANCEL')
  assert.equal(movements[0].quantity_change, -3)
  assert.equal(movements[0].quantity_after, 5)
  assert.equal(movements[0].ref_id, receiptId)
})

test('không hủy phiếu khi tồn kho không đủ', async () => {
  const receiptId = await createDraftReceipt(admin, [productLine(cpu, 3, 2500000), productLine(ram, 4, 800000)])
  expectStatus(await post(URL + '/' + receiptId + '/complete', admin), 200)
  assert.equal(await stockOf(cpu), 8)
  assert.equal(await stockOf(ram), 6)
  await db.execute('UPDATE products SET quantity = 1 WHERE product_id = ?', [ram.product_id])

  expectStatus(await post(URL + '/' + receiptId + '/cancel', admin), 400)
  assert.equal(await stockOf(cpu), 8)
  assert.equal(await stockOf(ram), 1)
  assert.equal((await movementsOf(cpu.product_id)).length, 1)
  assert.equal((await get(URL + '/' + receiptId, admin)).body.status, 'COMPLETED')
})

test('thêm sửa tìm nhà cung cấp', async () => {
  const supplierId = await createSupplier(sale, 'NCC Mot')
  await createSupplier(admin, 'An Phat')

  const all = await get('/api/admin/suppliers', sale)
  expectStatus(all, 200)
  assert.equal(all.body.length, 2)
  assert.equal(all.body[0].name, 'An Phat')
  assert.equal(all.body[1].name, 'NCC Mot')
  assert.equal(all.body[1].phone, '0901111222')
  assert.equal(all.body[1].zalo, 'zalo-NCC Mot')
  assert.equal(all.body[1].note, 'Giao nhanh')
  assert.equal(all.body[1].isActive, true)

  const edited = await patch('/api/admin/suppliers/' + supplierId, sale, { phone: '0988888888', isActive: false })
  expectStatus(edited, 200)
  assert.equal(edited.body.name, 'NCC Mot')
  assert.equal(edited.body.phone, '0988888888')
  assert.equal(edited.body.isActive, false)

  const one = await get('/api/admin/suppliers/' + supplierId, admin)
  expectStatus(one, 200)
  assert.equal(one.body.phone, '0988888888')
  const active = await get('/api/admin/suppliers?activeOnly=true', admin)
  assert.equal(active.body.length, 1)
  assert.equal(active.body[0].name, 'An Phat')
  assert.equal((await get('/api/admin/suppliers?keyword=mot', admin)).body.length, 1)

  expectStatus(await post('/api/admin/suppliers', sale, { name: '  ' }), 400)
  expectStatus(await patch('/api/admin/suppliers/' + supplierId, sale, { name: '' }), 400)
  expectStatus(await get('/api/admin/suppliers/9999', sale), 404)
  expectStatus(await get('/api/admin/suppliers', tech), 403)
  expectStatus(await post('/api/admin/suppliers', tech, { name: 'X' }), 403)
})

test('thợ không vào được phiếu nhập', async () => {
  const receiptId = await createDraftReceipt(sale, [productLine(cpu, 1, 2500000)])
  expectStatus(await get(URL, tech), 403)
  expectStatus(await get(URL + '/' + receiptId, tech), 403)
  expectStatus(await post(URL, tech, { lines: [productLine(cpu, 1, 1)] }), 403)
  expectStatus(await post(URL + '/' + receiptId + '/complete', tech), 403)
  expectStatus(await post(URL + '/' + receiptId + '/cancel', tech), 403)
})

test('từ chối dòng phiếu nhập sai', async () => {
  expectStatus(await post(URL, sale, { lines: [] }), 400)
  expectStatus(await post(URL, sale, { lines: [productLine(cpu, 0, 1000)] }), 400)
  expectStatus(await post(URL, sale, { lines: [productLine(cpu, 1, -1)] }), 400)
  expectStatus(await post(URL, sale, { lines: [{ quantity: 1, purchasePrice: 1 }] }), 400)
  expectStatus(await post(URL, sale, { lines: [{ productId: 9999, quantity: 1, purchasePrice: 1 }] }), 404)
  expectStatus(await post(URL, sale, { lines: [{ newProductName: 'X', newProductSku: 'CPU-001', quantity: 1, purchasePrice: 1 }] }), 409)
  expectStatus(await post(URL, sale, { lines: [productLine(cpu, 1, 1)], receivedDate: '2026-02-31' }), 400)
  expectStatus(await get(URL + '/9999', sale), 404)
})

test('phiếu nhập khi hàng về chỉ cộng kho dòng có sản phẩm', async () => {
  const member = await createUser('member@test.com', 'MEMBER')
  const order = await createOrderWithStatus(member, cpu, 1, 'WAITING_STOCK')
  const lines = [
    { productId: cpu.product_id, name: 'Ryzen 5', quantity: 2, purchasePrice: 2500000 },
    { productId: null, name: 'Tan nhiet custom', quantity: 1, purchasePrice: 500000 },
  ]
  const receipt = await createCompletedForOrderArrival(order, lines, sale)

  assert.equal(receipt.status, 'COMPLETED')
  assert.equal(receipt.order_id, order.order_id)
  assert.ok(receipt.receipt_code.startsWith('PN'))
  assert.notEqual(receipt.completed_at, null)
  assert.equal(receipt.total_cost, 5500000)
  assert.equal(await stockOf(cpu), 7)
  const movements = await movementsOf(cpu.product_id)
  assert.equal(movements.length, 1)
  assert.equal(movements[0].movement_type, 'RECEIPT')
  assert.equal(movements[0].ref_id, receipt.receipt_id)
  assert.equal((await db.findAll('SELECT * FROM stock_movement')).length, 1)
})
