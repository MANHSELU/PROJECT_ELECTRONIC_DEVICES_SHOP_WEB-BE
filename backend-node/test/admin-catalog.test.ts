import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createProduct, createUser, db, expectStatus, findById, get, patch, post, remove, send, useApi } from './helpers.ts'

useApi()

let admin: Row
let member: Row
let category: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  member = await createUser('member@test.com', 'MEMBER')
  category = await createCategory('MCU')
})

function productJson(sku: string, price: number): Row {
  return { name: 'ESP32 DevKit', sku: sku, price: price, quantity: 20, categoryId: category.category_id }
}

function buildForm(data: Row, imageCount: number, imageName = 'a.png', imageType = 'image/png'): FormData {
  const form = new FormData()
  form.append('data', new Blob([JSON.stringify(data)], { type: 'application/json' }))
  for (let i = 0; i < imageCount; i++) {
    form.append('images', new Blob([new Uint8Array([1, 2, 3])], { type: imageType }), imageName)
  }
  return form
}

async function create(data: Row, imageCount = 1) {
  return await post('/api/admin/products', admin, buildForm(data, imageCount))
}

async function update(product: Row, data: Row, user = admin, imageCount = 0) {
  return await send('PATCH', '/api/admin/products/' + product.product_id, user, buildForm(data, imageCount))
}

async function countRows(table: string): Promise<number> {
  return (await db.findOne('SELECT COUNT(*) AS total FROM ??', [table]))?.total
}

async function createCategoryViaApi(name: string, parentId: number | null): Promise<number> {
  const result = await post('/api/admin/categories', admin, { name: name, parentId: parentId })
  expectStatus(result, 201)
  return result.body.id
}

test('admin tạo sản phẩm', async () => {
  const data = { ...productJson('ESP-100', 150000), minOrderQty: 2, priceTiers: [{ minQty: 10, unitPrice: 140000 }], attributes: [{ name: 'Voltage', value: '3.3', unit: 'V' }] }
  const result = await create(data)
  expectStatus(result, 201)
  assert.equal(result.body.sku, 'ESP-100')
  assert.equal(result.body.minOrderQty, 2)
  assert.equal(result.body.priceTiers.length, 1)
  assert.equal(result.body.attributes.length, 1)
  assert.equal(result.body.images.length, 1)
  assert.equal(result.body.thumbnail, result.body.images[0].url)
  assert.equal(await countRows('products'), 1)
  const movement = await db.findOne('SELECT * FROM stock_movement')
  assert.equal(movement?.quantity_change, 20)
  assert.equal(movement?.reason, 'Tồn đầu kỳ')
})

test('trùng SKU trả 409', async () => {
  expectStatus(await create(productJson('DUP-1', 1000)), 201)
  expectStatus(await create(productJson('DUP-1', 2000)), 409)
  assert.equal(await countRows('products'), 1)
})

test('dữ liệu sản phẩm sai trả 400', async () => {
  const good = productJson('S-1', 1000)
  expectStatus(await create({ ...good, price: 0 }), 400)
  expectStatus(await create({ ...good, price: -5 }), 400)
  expectStatus(await create({ ...good, name: undefined }), 400)
  expectStatus(await create({ ...good, sku: undefined }), 400)
  expectStatus(await create({ ...good, quantity: -1 }), 400)
  expectStatus(await create({ ...good, categoryId: 99999 }), 400)
  assert.equal(await countRows('products'), 0)
})

test('sản phẩm cần ít nhất một ảnh', async () => {
  expectStatus(await create(productJson('NOIMG', 1000), 0), 400)
})

test('ảnh phải đúng loại', async () => {
  expectStatus(await post('/api/admin/products', admin, buildForm(productJson('BADIMG', 1000), 1, 'a.gif', 'image/gif')), 400)
})

test('giá bậc phải nhỏ hơn giá gốc', async () => {
  expectStatus(await create({ ...productJson('TIER-1', 1000), priceTiers: [{ minQty: 5, unitPrice: 1500 }] }), 400)
})

test('admin sửa sản phẩm', async () => {
  const product = await createProduct('Old', 'OLD-1', category, 1000, 5)
  const result = await update(product, { name: 'New name', price: 2000 })
  expectStatus(result, 200)
  assert.equal(result.body.name, 'New name')
  assert.equal(result.body.price, 2000)
  assert.equal(result.body.quantity, 5)
})

test('sale chỉ sửa được thông tin thường', async () => {
  const sale = await createUser('sale@test.com', 'SALE')
  const product = await createProduct('Old', 'OLD-1', category, 1000, 5)
  expectStatus(await update(product, { price: 2000 }, sale), 403, 20010)
  expectStatus(await update(product, { description: 'Moi' }, sale), 200)
})

test('thêm và xóa ảnh', async () => {
  const product = await createProduct('Old', 'OLD-1', category, 1000, 5)
  const added = await update(product, {}, admin, 2)
  expectStatus(added, 200)
  assert.equal(added.body.images.length, 2)
  expectStatus(await update(product, {}, admin, 7), 400, 6009)
  const url = '/api/admin/products/' + product.product_id + '/images/'
  expectStatus(await remove(url + '99999', admin), 404, 6010)
  expectStatus(await remove(url + added.body.images[0].id, admin), 200)
  expectStatus(await remove(url + added.body.images[1].id, admin), 400, 6011)
})

test('không lấy SKU của sản phẩm khác', async () => {
  await createProduct('A', 'SKU-A', category, 1000, 5)
  const second = await createProduct('B', 'SKU-B', category, 1000, 5)
  expectStatus(await update(second, { sku: 'SKU-A' }), 409)
})

test('xóa chỉ là ẩn sản phẩm', async () => {
  const product = await createProduct('Old', 'OLD-1', category, 1000, 5)
  expectStatus(await remove('/api/admin/products/' + product.product_id, admin), 200)
  assert.equal((await findById('products', 'product_id', product.product_id)).is_active, false)
  expectStatus(await get('/api/products/' + product.product_id, null), 404)
  expectStatus(await get('/api/admin/products/' + product.product_id, admin), 200)
})

test('danh sách sản phẩm có tìm kiếm và kiểm tra phân trang', async () => {
  await createProduct('ESP32', 'ESP-1', category, 1000, 5)
  await createProduct('Uno', 'ARD-1', category, 1000, 5)
  assert.equal((await get('/api/admin/products', admin)).body.totalElements, 2)
  assert.equal((await get('/api/admin/products?keyword=esp', admin)).body.totalElements, 1)
  expectStatus(await get('/api/admin/products?size=101', admin), 400)
})

test('member không quản lý được sản phẩm', async () => {
  expectStatus(await post('/api/admin/products', member, buildForm(productJson('M-1', 1000), 1)), 403)
  expectStatus(await get('/api/admin/products', member), 403)
})

test('admin tạo danh mục có slug', async () => {
  const result = await post('/api/admin/categories', admin, { name: 'Cam bien' })
  expectStatus(result, 201)
  assert.equal(result.body.name, 'Cam bien')
  assert.equal(result.body.slug, 'cam-bien')
  assert.equal((await post('/api/admin/categories', admin, { name: 'Điện trở' })).body.slug, 'dien-tro')
  assert.equal((await post('/api/admin/categories', admin, { name: 'Cảm biến' })).body.slug, 'cam-bien-2')
})

test('tên danh mục là bắt buộc', async () => {
  expectStatus(await post('/api/admin/categories', admin, { name: '  ' }), 400)
  expectStatus(await post('/api/admin/categories', admin, {}), 400)
})

test('cây danh mục tối đa 3 cấp', async () => {
  const level2 = await createCategoryViaApi('Level two', category.category_id)
  const level3 = await createCategoryViaApi('Level three', level2)
  expectStatus(await post('/api/admin/categories', admin, { name: 'Level four', parentId: level3 }), 400, 2001)
})

test('danh mục không thể nằm trong con của nó', async () => {
  const level1 = category.category_id
  const level2 = await createCategoryViaApi('Level two', level1)
  expectStatus(await patch('/api/admin/categories/' + level1, admin, { parentId: level2 }), 400, 2002)
  expectStatus(await patch('/api/admin/categories/' + level1, admin, { parentId: level1 }), 400)
})

test('chuyển cả nhánh không vượt 3 cấp', async () => {
  const level2 = await createCategoryViaApi('Level two', category.category_id)
  const other1 = await createCategoryViaApi('Other root', null)
  const other2 = await createCategoryViaApi('Other child', other1)
  expectStatus(await patch('/api/admin/categories/' + level2, admin, { parentId: other2 }), 200)
  expectStatus(await patch('/api/admin/categories/' + other1, admin, { parentId: level2 }), 400)
})

test('chuyển danh mục về gốc', async () => {
  const level2 = await createCategoryViaApi('Level two', category.category_id)
  expectStatus(await patch('/api/admin/categories/' + level2, admin, { moveToRoot: true }), 200)
  assert.equal((await findById('category', 'category_id', level2)).parent_id, null)
})

test('danh mục còn danh mục con thì không xóa được', async () => {
  await createCategoryViaApi('Level two', category.category_id)
  expectStatus(await remove('/api/admin/categories/' + category.category_id, admin), 400, 2003)
})

test('danh mục còn sản phẩm thì không xóa được', async () => {
  await createProduct('ESP32', 'ESP-1', category, 1000, 5)
  expectStatus(await remove('/api/admin/categories/' + category.category_id, admin), 400, 2004)
})

test('danh mục trống xóa được', async () => {
  expectStatus(await remove('/api/admin/categories/' + category.category_id, admin), 200)
  assert.equal(await countRows('category'), 0)
  expectStatus(await remove('/api/admin/categories/99999', admin), 400)
})

test('member không quản lý được danh mục', async () => {
  expectStatus(await remove('/api/admin/categories/' + category.category_id, member), 403)
})

test('dashboard trả đủ các phần', async () => {
  const result = await get('/api/admin/dashboard', admin)
  expectStatus(result, 200)
  assert.equal(result.body.revenueByDay.length, 30)
  assert.notEqual(result.body.ordersByStatus, undefined)
  assert.notEqual(result.body.totals.totalRevenue, undefined)
  assert.notEqual(result.body.totals.totalOrders, undefined)
  assert.equal(result.body.totals.totalCustomers, 1)
  assert.ok(Array.isArray(result.body.topProducts))
  assert.ok(Array.isArray(result.body.lowStockProducts))
})

test('dashboard có sản phẩm sắp hết hàng', async () => {
  await createProduct('Low', 'LOW-1', category, 1000, 2)
  await createProduct('Plenty', 'PLENTY-1', category, 1000, 500)
  const result = await get('/api/admin/dashboard', admin)
  assert.equal(result.body.lowStockProducts.length, 1)
  assert.equal(result.body.lowStockProducts[0].sku, 'LOW-1')
})

test('số ngày của dashboard có giới hạn', async () => {
  expectStatus(await get('/api/admin/dashboard?days=0', admin), 400)
  expectStatus(await get('/api/admin/dashboard?days=1826', admin), 400)
  const result = await get('/api/admin/dashboard?days=7', admin)
  expectStatus(result, 200)
  assert.equal(result.body.revenueByDay.length, 7)
})
