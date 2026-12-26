import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import ExcelJS from 'exceljs'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, db, expectStatus, findById, get, post, stockOf, useApi } from './helpers.ts'
import type { ApiResult } from './helpers.ts'

useApi()

const XLSX_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const PRODUCT_TITLES = ['Tên sản phẩm', 'SKU', 'Danh mục', 'Hãng sản xuất', 'Mã nhà sản xuất', 'Giá bán', 'Số lượng đặt tối thiểu', 'Mô tả', 'Đang bán']
const SUPPLIER_TITLES = ['Tên', 'Số điện thoại', 'Zalo', 'Ghi chú']
const RECEIPT_TITLES = ['Mã sản phẩm', 'Tên sản phẩm', 'Số lượng', 'Giá nhập']

let admin: Row
let sale: Row
let category: Row
let cpu: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  category = await createCategory('CPU')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 3000000, 5)
})

async function buildXlsx(titles: string[], rows: any[][]): Promise<Buffer> {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Data')
  sheet.addRow(titles)
  for (const row of rows) {
    sheet.addRow(row)
  }
  return Buffer.from(await workbook.xlsx.writeBuffer())
}

async function upload(url: string, user: Row, fileName: string, content: Buffer): Promise<ApiResult> {
  const form = new FormData()
  form.append('file', new Blob([new Uint8Array(content)], { type: XLSX_TYPE }), fileName)
  return await post(url, user, form)
}

async function readWorkbook(result: ApiResult) {
  expectStatus(result, 200)
  assert.equal(result.headers.get('content-type'), XLSX_TYPE)
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(result.raw as any)
  return workbook
}

async function countRows(table: string): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM ??', [table]))?.total
}

async function findBySku(sku: string): Promise<Row | null> {
  return await db.findOne('SELECT * FROM products WHERE sku = ?', [sku])
}

test('file mẫu sản phẩm có sheet danh mục và dòng ví dụ', async () => {
  const workbook = await readWorkbook(await get('/api/admin/products/import-template', admin))
  assert.equal(workbook.worksheets.length, 2)
  assert.equal(workbook.worksheets[0].getCell('A1').value, 'Tên sản phẩm')
  assert.equal(workbook.worksheets[0].getCell('B2').value, 'VIDU-K1')
  assert.equal(workbook.worksheets[1].getCell('A2').value, 'CPU')
})

test('sale tải được file mẫu nhà cung cấp và phiếu nhập', async () => {
  await readWorkbook(await get('/api/admin/suppliers/import-template', sale))
  const workbook = await readWorkbook(await get('/api/admin/stock-receipts/import-template', sale))
  assert.equal(workbook.worksheets[1].getCell('A2').value, cpu.product_id)
  assert.equal(workbook.worksheets[1].getCell('B2').value, 'Ryzen 5')
})

test('các file mẫu nhập lại được', async () => {
  const products = await get('/api/admin/products/import-template', admin)
  const imported = await upload('/api/admin/products/import', admin, 'a.xlsx', products.raw)
  expectStatus(imported, 200)
  assert.deepEqual(imported.body, { created: 1, updated: 0 })
  assert.equal((await findBySku('VIDU-K1'))?.warranty_months, 12)
  const suppliers = await get('/api/admin/suppliers/import-template', admin)
  assert.deepEqual((await upload('/api/admin/suppliers/import', admin, 'a.xlsx', suppliers.raw)).body, { created: 1, updated: 0 })
  const lines = await get('/api/admin/stock-receipts/import-template', admin)
  assert.deepEqual((await upload('/api/admin/stock-receipts/import-lines', admin, 'a.xlsx', lines.raw)).body, [
    { productId: cpu.product_id, productName: 'Ryzen 5', quantity: 10, unitCost: 1000000 },
  ])
})

test('nhập sản phẩm thêm và sửa mà không đổi tồn kho', async () => {
  const rows = [
    ['Ryzen 5 moi', 'CPU-001', 'cpu', 'AMD', '100-000001', 3500000, 1, 'Mo ta moi', 'Có'],
    ['Core i5', 'CPU-002', 'CPU', 'Intel', 'BX123', 4000000, null, null, 'Không'],
  ]
  const result = await upload('/api/admin/products/import', admin, 'products.xlsx', await buildXlsx(PRODUCT_TITLES, rows))
  expectStatus(result, 200)
  assert.equal(result.body.created, 1)
  assert.equal(result.body.updated, 1)
  const updated = await findBySku('CPU-001')
  assert.equal(updated?.product_name, 'Ryzen 5 moi')
  assert.equal(updated?.product_price, 3500000)
  assert.equal(updated?.quantity, 5)
  const created = await findBySku('CPU-002')
  assert.equal(created?.quantity, 0)
  assert.equal(created?.is_active, false)
  assert.equal(created?.category_id, category.category_id)
})

test('một dòng sai thì không lưu sản phẩm nào', async () => {
  const rows = [
    ['Core i5', 'CPU-002', 'CPU', 'Intel', 'BX123', 4000000, 1, null, 'Có'],
    ['Core i7', 'CPU-003', 'Khong co', 'Intel', 'BX456', -5, 1, null, 'Có'],
  ]
  const result = await upload('/api/admin/products/import', admin, 'products.xlsx', await buildXlsx(PRODUCT_TITLES, rows))
  expectStatus(result, 400, 25002)
  assert.deepEqual(result.body.rows, [{ row: 3, message: 'Không tìm thấy danh mục "Khong co"; Giá bán phải là số nguyên từ 1 đến 1 tỷ' }])
  assert.equal(await countRows('products'), 1)
  assert.equal(await findBySku('CPU-002'), null)
})

test('sale không nhập được sản phẩm', async () => {
  const rows = [['Core i5', 'CPU-002', 'CPU', 'Intel', 'BX123', 4000000, 1, null, 'Có']]
  expectStatus(await upload('/api/admin/products/import', sale, 'products.xlsx', await buildXlsx(PRODUCT_TITLES, rows)), 403)
  expectStatus(await get('/api/admin/products/import-template', sale), 403)
  assert.equal(await countRows('products'), 1)
})

test('từ chối file không phải xlsx và sai tiêu đề', async () => {
  const url = '/api/admin/suppliers/import'
  expectStatus(await upload(url, sale, 'suppliers.csv', Buffer.from('Ten,SDT')), 400, 25000)
  expectStatus(await upload(url, sale, 'suppliers.xlsx', Buffer.from('Ten,SDT')), 400, 25000)
  const wrong = await upload(url, sale, 'suppliers.xlsx', await buildXlsx(['Name', 'Phone', 'Zalo', 'Note'], [['Cong ty A', '0901']]))
  expectStatus(wrong, 400, 25000)
  assert.deepEqual(wrong.body.rows, [])
})

test('nhập nhà cung cấp từ chối số điện thoại sai', async () => {
  const content = await buildXlsx(SUPPLIER_TITLES, [['NCC Sai', 'abc']])
  expectStatus(await upload('/api/admin/suppliers/import', sale, 'suppliers.xlsx', content), 400)
  assert.equal(await countRows('supplier'), 0)
})

test('nhập nhà cung cấp thêm và sửa theo tên', async () => {
  const id = await db.insert('supplier', { name: 'Cong ty A', phone: '0900000001', is_active: true })
  const rows = [['  cong ty a ', '0911111111', 'zalo-a', null], [], ['Cong ty B', '0922222222', null, 'Giao nhanh']]
  const result = await upload('/api/admin/suppliers/import', sale, 'suppliers.xlsx', await buildXlsx(SUPPLIER_TITLES, rows))
  expectStatus(result, 200)
  assert.equal(result.body.created, 1)
  assert.equal(result.body.updated, 1)
  assert.equal(await countRows('supplier'), 2)
  const updated = await findById('supplier', 'supplier_id', id)
  assert.equal(updated.phone, '0911111111')
  assert.equal(updated.zalo, 'zalo-a')
})

test('một dòng sai thì không lưu nhà cung cấp nào', async () => {
  const rows = [
    ['Cong ty B', '0922222222'],
    [null, '0933333333', null, 'Thieu ten'],
  ]
  const result = await upload('/api/admin/suppliers/import', admin, 'suppliers.xlsx', await buildXlsx(SUPPLIER_TITLES, rows))
  expectStatus(result, 400, 25002)
  assert.equal(result.body.rows[0].row, 3)
  assert.equal(await countRows('supplier'), 0)
})

test('đọc dòng phiếu nhập mà không lưu', async () => {
  const rows = [
    [cpu.product_id, null, 3, 2500000],
    [null, 'ryzen 5', 2, 2400000],
  ]
  const result = await upload('/api/admin/stock-receipts/import-lines', sale, 'lines.xlsx', await buildXlsx(RECEIPT_TITLES, rows))
  expectStatus(result, 200)
  assert.deepEqual(result.body, [
    { productId: cpu.product_id, productName: 'Ryzen 5', quantity: 3, unitCost: 2500000 },
    { productId: cpu.product_id, productName: 'Ryzen 5', quantity: 2, unitCost: 2400000 },
  ])
  assert.equal(await countRows('stock_receipt'), 0)
  assert.equal(await stockOf(cpu), 5)
})

test('báo dòng phiếu nhập có sản phẩm lạ và số lượng sai', async () => {
  const rows = [
    [999, null, 3, 100],
    [cpu.product_id, null, 0, 100],
  ]
  const result = await upload('/api/admin/stock-receipts/import-lines', admin, 'lines.xlsx', await buildXlsx(RECEIPT_TITLES, rows))
  expectStatus(result, 400, 25002)
  assert.equal(result.body.rows.length, 2)
  assert.equal(result.body.rows[0].row, 2)
  assert.equal(result.body.rows[1].row, 3)
})

test('đọc đúng ô công thức, ô ngày và ô gộp', async () => {
  const workbook = new ExcelJS.Workbook()
  const sheet = workbook.addWorksheet('Data')
  sheet.addRow(RECEIPT_TITLES)
  sheet.addRow([{ formula: '1-1', result: 0 }, null, new Date('1900-01-05T00:00:00Z'), { formula: '5*100', result: 500 }])
  sheet.addRow([cpu.product_id, null, 1, null])
  sheet.mergeCells('C3:D3')
  const content = Buffer.from(await workbook.xlsx.writeBuffer())
  const result = await upload('/api/admin/stock-receipts/import-lines', admin, 'lines.xlsx', content)
  assert.deepEqual(result.body.rows, [
    { row: 2, message: 'Không tìm thấy sản phẩm có mã 0' },
    { row: 3, message: 'Thiếu Giá nhập' },
  ])
})
