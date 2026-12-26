import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addAttribute, addPriceTier, createCategory, createProduct, db, expectStatus, get, useApi } from './helpers.ts'

const { addDays, toDateTimeText } = await import('../src/utils/dates.ts')

useApi()

let mcu: Row
let esp: Row
let esp32: Row
let hidden: Row

async function setInfo(product: Row, manufacturer: string, daysAgo: number, soldCount: number): Promise<void> {
  await db.execute('UPDATE products SET manufacturer = ?, created_at = ?, sold_count = ? WHERE product_id = ?', [
    manufacturer,
    toDateTimeText(addDays(new Date(), -daysAgo)),
    soldCount,
    product.product_id,
  ])
}

beforeEach(async () => {
  mcu = await createCategory('MCU')
  esp = await createCategory('ESP', mcu.category_id)
  const sensor = await createCategory('Sensor')
  esp32 = await createProduct('ESP32 DevKit', 'ESP-001', esp, 150000, 20)
  await setInfo(esp32, 'Espressif', 3, 50)
  await addAttribute(esp32, 'Voltage', '3.3V')
  await addAttribute(esp32, 'Package', 'Module')
  const arduino = await createProduct('Arduino Uno', 'ARD-001', mcu, 250000, 0)
  await setInfo(arduino, 'Arduino', 2, 10)
  await addAttribute(arduino, 'Voltage', '5V')
  await addAttribute(arduino, 'Package', 'DIP')
  const resistor = await createProduct('Resistor 10K', 'RES-010', sensor, 500, 1000)
  await setInfo(resistor, 'Yageo', 1, 99)
  await addAttribute(resistor, 'Voltage', '12V')
  hidden = await createProduct('Hidden Item', 'HID-001', sensor, 100, 5)
  await db.execute('UPDATE products SET is_active = false WHERE product_id = ?', [hidden.product_id])
})

async function expectTotal(query: string, total: number) {
  const result = await get('/api/products?' + query, null)
  expectStatus(result, 200)
  assert.equal(result.body.totalElements, total, query)
  return result.body
}

test('danh sách chỉ có sản phẩm đang bán, mới nhất trước', async () => {
  const body = await expectTotal('', 3)
  assert.equal(body.page, 0)
  assert.equal(body.size, 12)
  assert.equal(body.content[0].sku, 'RES-010')
  assert.equal(body.content[2].sku, 'ESP-001')
  assert.deepEqual(body.content[2].category, { id: esp.category_id, name: 'ESP' })
  assert.equal(body.content[2].thumbnail, null)
})

test('phân trang', async () => {
  const first = await expectTotal('size=2&page=0', 3)
  assert.equal(first.content.length, 2)
  assert.equal(first.totalPages, 2)
  const second = await expectTotal('size=2&page=1', 3)
  assert.equal(second.content.length, 1)
})

test('tìm theo tên, sku và hãng', async () => {
  await expectTotal('keyword=esp32', 1)
  await expectTotal('keyword=ard-001', 1)
  await expectTotal('keyword=yageo', 1)
  await expectTotal('keyword=khongco', 0)
})

test('lọc danh mục gồm cả danh mục con', async () => {
  await expectTotal('categoryId=' + mcu.category_id, 2)
  await expectTotal('categoryId=' + esp.category_id, 1)
})

test('lọc nhiều hãng là HOẶC', async () => {
  await expectTotal('manufacturer=Espressif&manufacturer=Arduino', 2)
  await expectTotal('manufacturer=Espressif', 1)
  await expectTotal('manufacturer=Espressif,Arduino', 2)
})

test('cùng tên thông số là HOẶC', async () => {
  await expectTotal('attr.Voltage=3.3V&attr.Voltage=5V', 2)
})

test('khác tên thông số là VÀ', async () => {
  const body = await expectTotal('attr.Voltage=3.3V&attr.Package=Module', 1)
  assert.equal(body.content[0].sku, 'ESP-001')
  await expectTotal('attr.Voltage=3.3V&attr.Package=DIP', 0)
})

test('lọc theo khoảng giá', async () => {
  const body = await expectTotal('minPrice=1000&maxPrice=200000', 1)
  assert.equal(body.content[0].sku, 'ESP-001')
  await expectTotal('minPrice=200000', 1)
})

test('lọc còn hàng', async () => {
  await expectTotal('inStock=true', 2)
  await expectTotal('inStock=false', 3)
})

test('sản phẩm hết hàng có trạng thái OUT_OF_STOCK', async () => {
  const body = await expectTotal('keyword=ard-001', 1)
  assert.equal(body.content[0].stockStatus, 'OUT_OF_STOCK')
})

test('mọi kiểu sắp xếp hợp lệ trả 200', async () => {
  for (const sort of ['newest', 'price_asc', 'price_desc', 'name_asc', 'name_desc', 'best_selling']) {
    await expectTotal('sort=' + sort, 3)
  }
})

test('thứ tự sắp xếp đúng', async () => {
  const priceAsc = await expectTotal('sort=price_asc', 3)
  assert.equal(priceAsc.content[0].sku, 'RES-010')
  assert.equal(priceAsc.content[2].sku, 'ARD-001')
  assert.equal((await expectTotal('sort=price_desc', 3)).content[0].sku, 'ARD-001')
  assert.equal((await expectTotal('sort=name_asc', 3)).content[0].sku, 'ARD-001')
  assert.equal((await expectTotal('sort=name_desc', 3)).content[0].sku, 'RES-010')
  const bestSelling = await expectTotal('sort=best_selling', 3)
  assert.equal(bestSelling.content[0].sku, 'RES-010')
  assert.equal(bestSelling.content[1].sku, 'ESP-001')
})

test('sort sai trả 400', async () => {
  expectStatus(await get('/api/products?sort=abc', null), 400, 5002)
})

test('page và size sai trả 400', async () => {
  expectStatus(await get('/api/products?size=0', null), 400)
  expectStatus(await get('/api/products?size=49', null), 400)
  expectStatus(await get('/api/products?page=-1', null), 400)
  expectStatus(await get('/api/products?size=48', null), 200)
})

test('chi tiết có thông số và đường dẫn danh mục', async () => {
  const result = await get('/api/products/' + esp32.product_id, null)
  expectStatus(result, 200)
  assert.equal(result.body.sku, 'ESP-001')
  assert.equal(result.body.attributes.length, 2)
  assert.deepEqual(
    result.body.breadcrumb.map((item: Row) => item.name),
    ['MCU', 'ESP'],
  )
  assert.equal(result.body.category.name, 'ESP')
})

test('chi tiết có bậc giá', async () => {
  await addPriceTier(esp32, 10, 140000)
  const result = await get('/api/products/' + esp32.product_id, null)
  assert.deepEqual(result.body.priceTiers, [{ minQty: 10, unitPrice: 140000 }])
})

test('sản phẩm ẩn hoặc không có trả 404', async () => {
  expectStatus(await get('/api/products/' + hidden.product_id, null), 404)
  expectStatus(await get('/api/products/99999', null), 404)
})

test('top sản phẩm bán chạy nhất trước', async () => {
  const result = await get('/api/products/top', null)
  expectStatus(result, 200)
  assert.equal(result.body.length, 3)
  assert.equal(result.body[0].sku, 'RES-010')
})

test('cây danh mục là công khai', async () => {
  const result = await get('/api/categories', null)
  expectStatus(result, 200)
  assert.equal(result.body.length, 2)
  assert.equal(result.body[0].children[0].name, 'ESP')
})

test('bộ lọc trả hãng, khoảng giá và thông số', async () => {
  const result = await get('/api/categories/' + mcu.category_id + '/filters', null)
  expectStatus(result, 200)
  assert.equal(result.body.manufacturers.length, 2)
  assert.equal(result.body.priceRange.min, 150000)
  assert.equal(result.body.priceRange.max, 250000)
  assert.equal(result.body.attributes.length, 2)
})

test('bộ lọc của danh mục không có trả 404', async () => {
  expectStatus(await get('/api/categories/99999/filters', null), 404)
})
