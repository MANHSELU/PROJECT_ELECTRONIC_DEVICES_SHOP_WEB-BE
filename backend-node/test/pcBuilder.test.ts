import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addAttribute, createCategory, createProduct, createUser, db, expectStatus, get, patch, post, put, remove, useApi } from './helpers.ts'

useApi()

let admin: Row
let sale: Row
let otherSale: Row
let tech: Row
let cpuCategory: Row
let intelCpu: Row
let amdCpu: Row
let intelBoardDdr4: Row
let amdBoardDdr5: Row
let ramDdr4: Row
let ramDdr5: Row
let vga: Row
let ssd: Row
let psu550: Row
let caseMatx: Row
let amdCooler: Row

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  otherSale = await createUser('sale2@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  cpuCategory = await createSlotCategory('CPU', 'CPU')
  const boardCategory = await createSlotCategory('Mainboard', 'MAINBOARD')
  const ramCategory = await createSlotCategory('RAM', 'RAM')
  const vgaCategory = await createSlotCategory('VGA', 'VGA')
  const storageCategory = await createSlotCategory('SSD', 'STORAGE')
  const psuCategory = await createSlotCategory('Nguon', 'PSU')
  const caseCategory = await createSlotCategory('Case', 'CASE')
  const coolerCategory = await createSlotCategory('Tan nhiet', 'COOLER')

  intelCpu = await createProduct('Intel i5', 'T-CPU-I5', cpuCategory, 3000000, 10)
  await addAttribute(intelCpu, 'Socket', 'LGA1700')
  await addAttribute(intelCpu, 'TDP (W)', '125')
  amdCpu = await createProduct('Ryzen 5', 'T-CPU-R5', cpuCategory, 4000000, 10)
  await addAttribute(amdCpu, 'Socket', 'AM5')
  await addAttribute(amdCpu, 'TDP (W)', '65')
  intelBoardDdr4 = await createProduct('B760M D4', 'T-MB-B760', boardCategory, 2500000, 5)
  await addAttribute(intelBoardDdr4, 'Socket', 'LGA1700')
  await addAttribute(intelBoardDdr4, 'Loại RAM', 'DDR4')
  await addAttribute(intelBoardDdr4, 'Chuẩn mainboard', 'ATX')
  await addAttribute(intelBoardDdr4, 'Số khe RAM', '2')
  amdBoardDdr5 = await createProduct('B650M', 'T-MB-B650', boardCategory, 4000000, 5)
  await addAttribute(amdBoardDdr5, 'Socket', 'AM5')
  await addAttribute(amdBoardDdr5, 'Loại RAM', 'DDR5')
  await addAttribute(amdBoardDdr5, 'Chuẩn mainboard', 'mATX')
  await addAttribute(amdBoardDdr5, 'Số khe RAM', '4')
  ramDdr4 = await createProduct('RAM DDR4 8GB', 'T-RAM-D4', ramCategory, 500000, 10)
  await addAttribute(ramDdr4, 'Loại RAM', 'DDR4')
  ramDdr5 = await createProduct('RAM DDR5 16GB', 'T-RAM-D5', ramCategory, 1500000, 10)
  await addAttribute(ramDdr5, 'Loại RAM', 'DDR5')
  vga = await createProduct('RTX 4070', 'T-VGA-4070', vgaCategory, 15000000, 2)
  await addAttribute(vga, 'TDP (W)', '200')
  ssd = await createProduct('SSD 1TB', 'T-SSD-1TB', storageCategory, 2000000, 10)
  psu550 = await createProduct('PSU 550W', 'T-PSU-550', psuCategory, 1000000, 10)
  await addAttribute(psu550, 'Công suất (W)', '550')
  caseMatx = await createProduct('Case mATX', 'T-CASE-M', caseCategory, 700000, 10)
  await addAttribute(caseMatx, 'Hỗ trợ mainboard', 'mATX, ITX')
  amdCooler = await createProduct('Wraith', 'T-COOL-W', coolerCategory, 200000, 10)
  await addAttribute(amdCooler, 'Socket', 'AM4, AM5')
})

async function createSlotCategory(name: string, slot: string): Promise<Row> {
  const category = await createCategory(name)
  await db.execute('UPDATE category SET build_slot = ? WHERE category_id = ?', [slot, category.category_id])
  return category
}

function item(product: Row, quantity: number) {
  return { productId: product.product_id, quantity: quantity }
}

async function check(...items: unknown[]): Promise<any> {
  const result = await post('/api/admin/pc-builder/check', sale, { items: items })
  expectStatus(result, 200)
  return result.body
}

function hasIssue(body: any, level: string, text: string): boolean {
  for (const issue of body.issues) {
    if (issue.level === level && issue.message.includes(text)) {
      return true
    }
  }
  return false
}

function buildJson(name: string, template: boolean, ...items: unknown[]) {
  return { name: name, note: 'Ghi chu', template: template, items: items }
}

async function createBuild(user: Row, name: string, template: boolean): Promise<number> {
  const result = await post('/api/admin/pc-builds', user, buildJson(name, template, item(amdCpu, 1), item(ramDdr5, 2)))
  expectStatus(result, 201)
  return result.body.id
}

test('sai socket là lỗi', async () => {
  const body = await check(item(intelCpu, 1), item(amdBoardDdr5, 1))
  assert.ok(hasIssue(body, 'ERROR', 'Socket CPU (LGA1700) không khớp'))
})

test('đúng socket thì không báo lỗi', async () => {
  const body = await check(item(amdCpu, 1), item(amdBoardDdr5, 1))
  assert.ok(!hasIssue(body, 'ERROR', 'Socket CPU'))
})

test('loại RAM không hỗ trợ là lỗi', async () => {
  const body = await check(item(amdBoardDdr5, 1), item(ramDdr4, 1))
  assert.ok(hasIssue(body, 'ERROR', 'nhưng mainboard chỉ hỗ trợ DDR5'))
})

test('quá nhiều thanh RAM là lỗi', async () => {
  const body = await check(item(intelBoardDdr4, 1), item(ramDdr4, 3))
  assert.ok(hasIssue(body, 'ERROR', 'Số thanh RAM (3) nhiều hơn số khe RAM'))
})

test('tính công suất nguồn', async () => {
  const body = await check(item(intelCpu, 1), item(vga, 1), item(psu550, 1))
  assert.equal(body.estimatedWatt, 405)
  assert.equal(body.recommendedWatt, 550)
  assert.ok(!hasIssue(body, 'ERROR', 'Nguồn'))
  const noVga = await check(item(amdCpu, 1))
  assert.equal(noVga.estimatedWatt, 145)
  assert.equal(noVga.recommendedWatt, 200)
})

test('nguồn yếu là lỗi', async () => {
  const body = await check(item(intelCpu, 1), item(vga, 2), item(psu550, 1))
  assert.equal(body.estimatedWatt, 605)
  assert.equal(body.recommendedWatt, 800)
  assert.ok(hasIssue(body, 'ERROR', 'Nguồn 550W thấp hơn công suất khuyến nghị 800W'))
  assert.ok(hasIssue(body, 'ERROR', 'Chỉ được chọn một Card màn hình'))
})

test('case không vừa mainboard là lỗi', async () => {
  const body = await check(item(intelBoardDdr4, 1), item(caseMatx, 1))
  assert.ok(hasIssue(body, 'ERROR', 'không hỗ trợ mainboard chuẩn ATX'))
  const ok = await check(item(amdBoardDdr5, 1), item(caseMatx, 1))
  assert.ok(!hasIssue(ok, 'ERROR', 'không hỗ trợ mainboard'))
})

test('tản nhiệt sai socket là cảnh báo', async () => {
  const body = await check(item(intelCpu, 1), item(amdCooler, 1))
  assert.ok(hasIssue(body, 'WARNING', 'không ghi hỗ trợ socket LGA1700'))
})

test('thiếu nhóm, thiếu thông số và thiếu hàng là cảnh báo', async () => {
  const empty = await check()
  for (const label of ['CPU', 'Mainboard', 'RAM', 'Ổ cứng', 'Nguồn']) {
    assert.ok(hasIssue(empty, 'WARNING', 'Chưa chọn ' + label))
  }
  assert.ok(!hasIssue(empty, 'WARNING', 'Chưa chọn Card màn hình'))

  const body = await check(item(amdBoardDdr5, 1), item(ssd, 1), item(vga, 1), item(caseMatx, 1))
  assert.ok(!hasIssue(body, 'WARNING', 'Chưa chọn Mainboard'))
  assert.equal(body.total, 21700000)

  const noSocketCpu = await createProduct('CPU no spec', 'T-CPU-X', cpuCategory, 1000000, 0)
  const missing = await check(item(noSocketCpu, 1), item(amdBoardDdr5, 1))
  assert.ok(hasIssue(missing, 'WARNING', 'Thiếu thông số "Socket" của CPU no spec nên không kiểm tra được'))
  assert.ok(hasIssue(missing, 'WARNING', 'CPU no spec: Thiếu hàng, sẽ đặt NCC'))
})

test('linh kiện không tồn tại là dữ liệu sai', async () => {
  expectStatus(await post('/api/admin/pc-builder/check', sale, { items: [{ productId: 9999, quantity: 1 }] }), 400, 27001)
  expectStatus(await post('/api/admin/pc-builder/check', sale, { items: [null] }), 400, 27001)
  expectStatus(await post('/api/admin/pc-builder/check', sale, { items: 'x' }), 400)
})

test('nhóm linh kiện trả về danh mục', async () => {
  const child = await createCategory('CPU Intel', cpuCategory.category_id)
  const result = await get('/api/admin/pc-builder/slots', sale)
  expectStatus(result, 200)
  assert.equal(result.body.length, 8)
  assert.equal(result.body[0].slot, 'CPU')
  assert.deepEqual(result.body[0].categoryIds, [cpuCategory.category_id, child.category_id])
  assert.equal(result.body[1].categoryIds.length, 1)
})

test('linh kiện tương thích đứng trước', async () => {
  const result = await get('/api/admin/pc-builder/parts?slot=CPU&selected=' + amdBoardDdr5.product_id, sale)
  expectStatus(result, 200)
  assert.equal(result.body.length, 2)
  assert.equal(result.body[0].name, 'Ryzen 5')
  assert.equal(result.body[0].compatible, true)
  assert.equal(result.body[0].reason, null)
  assert.equal(result.body[1].name, 'Intel i5')
  assert.equal(result.body[1].compatible, false)
  assert.ok(result.body[1].reason.includes('Socket CPU'))
  assert.equal(result.body[0].attributes.Socket, 'AM5')
})

test('lọc theo từ khóa và bỏ hàng ngừng bán', async () => {
  await db.execute('UPDATE products SET is_active = false WHERE product_id = ?', [intelCpu.product_id])
  const cpus = await get('/api/admin/pc-builder/parts?slot=CPU', sale)
  expectStatus(cpus, 200)
  assert.equal(cpus.body.length, 1)
  const rams = await get('/api/admin/pc-builder/parts?slot=RAM&keyword=ddr5', sale)
  expectStatus(rams, 200)
  assert.equal(rams.body.length, 1)
  assert.equal(rams.body[0].sku, 'T-RAM-D5')
  expectStatus(await get('/api/admin/pc-builder/parts?slot=ABC', sale), 400)
  expectStatus(await get('/api/admin/pc-builder/parts', sale), 400)
})

test('quyền trên cấu hình đã lưu', async () => {
  const ownUrl = '/api/admin/pc-builds/' + (await createBuild(sale, 'Cau hinh cua sale', false))
  const templateUrl = '/api/admin/pc-builds/' + (await createBuild(otherSale, 'Cau hinh mau', true))
  const privateUrl = '/api/admin/pc-builds/' + (await createBuild(otherSale, 'Cau hinh rieng sale 2', false))
  assert.equal((await get('/api/admin/pc-builds', sale)).body.length, 2)
  assert.equal((await get('/api/admin/pc-builds', otherSale)).body.length, 2)
  expectStatus(await get('/api/admin/pc-builds', admin), 403)
  const template = await get(templateUrl, sale)
  expectStatus(template, 200)
  assert.equal(template.body.template, true)
  assert.equal(template.body.canEdit, true)
  const own = await get(ownUrl, sale)
  expectStatus(own, 200)
  assert.equal(own.body.lines.length, 2)
  assert.equal(own.body.lines[1].quantity, 2)
  assert.equal(own.body.lines[1].slot, 'RAM')
  assert.equal(own.body.canEdit, true)
  assert.equal(own.body.total, 7000000)
  expectStatus(await get(ownUrl, otherSale), 403)
  expectStatus(await get(privateUrl, sale), 403)
  expectStatus(await get(templateUrl, otherSale), 200)

  const update = buildJson('Da sua', false, item(intelCpu, 1))
  expectStatus(await put(ownUrl, otherSale, update), 403)
  expectStatus(await put(privateUrl, sale, update), 403)
  const editedTemplate = await put(templateUrl, sale, buildJson('Mau da sua', true, item(intelCpu, 1)))
  expectStatus(editedTemplate, 200)
  assert.equal(editedTemplate.body.name, 'Mau da sua')
  const edited = await put(ownUrl, sale, update)
  expectStatus(edited, 200)
  assert.equal(edited.body.name, 'Da sua')
  assert.equal(edited.body.lines.length, 1)
  expectStatus(await put(ownUrl, admin, update), 403)

  expectStatus(await remove(privateUrl, sale), 403)
  expectStatus(await remove(templateUrl, admin), 403)
  expectStatus(await remove(ownUrl, otherSale), 403)
  expectStatus(await remove(ownUrl, sale), 200)
  expectStatus(await get(ownUrl, sale), 404)
  expectStatus(await remove(templateUrl, sale), 200)
})

test('sale lưu được cấu hình mẫu', async () => {
  const created = await post('/api/admin/pc-builds', sale, buildJson('Mau', true, item(amdCpu, 1)))
  expectStatus(created, 201)
  assert.equal(created.body.template, true)
  expectStatus(await post('/api/admin/pc-builds', admin, buildJson('Mau', true, item(amdCpu, 1))), 403)
  expectStatus(await post('/api/admin/pc-builds', sale, buildJson('', false, item(amdCpu, 1))), 400)
})

test('kỹ thuật viên và khách bị chặn', async () => {
  const member = await createUser('member@test.com', 'MEMBER')
  expectStatus(await get('/api/admin/pc-builder/slots', tech), 403)
  expectStatus(await get('/api/admin/pc-builder/parts?slot=CPU', tech), 403)
  expectStatus(await post('/api/admin/pc-builder/check', tech, { items: [] }), 403)
  expectStatus(await get('/api/admin/pc-builds', tech), 403)
  expectStatus(await post('/api/admin/pc-builds', tech, buildJson('X', false, item(amdCpu, 1))), 403)
  expectStatus(await get('/api/admin/pc-builder/slots', member), 403)
  expectStatus(await get('/api/admin/pc-builds', member), 403)
})

test('admin gán được nhóm Build PC cho danh mục', async () => {
  const category = await createCategory('Phu kien')
  const url = '/api/admin/categories/' + category.category_id
  const saved = await patch(url, admin, { buildSlot: 'VGA' })
  expectStatus(saved, 200)
  assert.equal(saved.body.buildSlot, 'VGA')
  const cleared = await patch(url, admin, { buildSlot: '' })
  expectStatus(cleared, 200)
  assert.equal(cleared.body.buildSlot, null)
  expectStatus(await patch(url, admin, { buildSlot: 'GPU' }), 400, 27006)
})
