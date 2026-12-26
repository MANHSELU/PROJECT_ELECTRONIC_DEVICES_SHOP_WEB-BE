import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { addPriceTier, createCategory, createProduct, createUser, db, expectStatus, get, patch, post, stockOf, useApi } from './helpers.ts'

const { AppException } = await import('../src/errors/AppException.ts')
const { expireQuotes } = await import('../src/jobs.ts')
const { markOrdered } = await import('../src/services/quoteService.ts')
const { addDays, addMinutes, today, toDateTimeText } = await import('../src/utils/dates.ts')

useApi()

let admin: Row
let sale: Row
let tech: Row
let cpu: Row
let ram: Row
const customLine = { lineType: 'CUSTOM', name: 'Card do hoa RTX 9090', spec: '24GB GDDR7', quantity: 1, unitPrice: 30000000 }

beforeEach(async () => {
  admin = await createUser('admin@test.com', 'ADMIN')
  sale = await createUser('sale@test.com', 'SALE')
  tech = await createUser('tech@test.com', 'TECHNICIAN')
  const category = await createCategory('CPU')
  cpu = await createProduct('Ryzen 5', 'CPU-001', category, 100000, 10)
  await updateProduct(cpu, { warranty_months: 36 })
  await addPriceTier(cpu, 5, 90000)
  ram = await createProduct('RAM 16GB', 'RAM-001', category, 50000, 1)
})

async function updateProduct(product: Row, data: Row): Promise<void> {
  await db.execute('UPDATE products SET ? WHERE product_id = ?', [data, product.product_id])
}

function stockLine(product: Row, quantity: number, unitPrice?: number) {
  return { lineType: 'STOCK', productId: product.product_id, quantity: quantity, warrantyMonths: 36, note: 'Bao hanh hang', unitPrice: unitPrice }
}

function plainLine(product: Row, quantity: number) {
  return { lineType: 'STOCK', productId: product.product_id, quantity: quantity }
}

function quoteJson(lines: unknown[], validUntil?: string) {
  return {
    customerName: 'Tran Van B',
    customerPhone: '0987654321',
    customerNote: 'Can may choi game',
    note: 'Bao gia noi bo',
    validUntil: validUntil,
    lines: lines,
  }
}

function customerJson(name: string, phone: string, lines: unknown[]) {
  return { customerName: name, customerPhone: phone, lines: lines }
}

async function createQuote(user: Row, body: unknown): Promise<any> {
  const result = await post('/api/admin/quotes', user, body)
  expectStatus(result, 201)
  return result.body
}

async function createDefaultQuote(): Promise<any> {
  return await createQuote(sale, quoteJson([stockLine(cpu, 5), stockLine(ram, 3, 45000), customLine]))
}

async function sendQuote(id: number) {
  const result = await post('/api/admin/quotes/' + id + '/send', sale)
  expectStatus(result, 200)
  return result
}

async function editQuote(id: number, body: unknown): Promise<any> {
  const result = await patch('/api/admin/quotes/' + id, sale, body)
  expectStatus(result, 200)
  return result.body
}

async function expectRejected(body: unknown): Promise<void> {
  expectStatus(await post('/api/admin/quotes', sale, body), 400)
}

async function setExpired(id: number): Promise<void> {
  await db.execute('UPDATE quote SET valid_until = ? WHERE quote_id = ?', [toDateTimeText(addDays(new Date(), -1)), id])
}

function withoutMillis(date: Date): string {
  return toDateTimeText(date).substring(0, 19)
}

test('tạo báo giá có hàng trong kho và hàng ngoài', async () => {
  const quote = await createDefaultQuote()
  const day = today().replaceAll('-', '')
  assert.equal(quote.quoteCode, 'BG' + day + '-0001')
  assert.equal(quote.status, 'DRAFT')
  assert.equal(quote.shareToken.length, 36)
  assert.equal(quote.createdBy, 'User sale@test.com')

  const validUntil = new Date(quote.validUntil)
  assert.ok(validUntil > addMinutes(addDays(new Date(), 3), -5))
  assert.ok(validUntil < addMinutes(addDays(new Date(), 3), 5))

  const lines = quote.lines
  assert.equal(lines.length, 3)
  assert.equal(lines[0].lineType, 'STOCK')
  assert.equal(lines[0].name, 'Ryzen 5')
  assert.equal(lines[0].unitPrice, 90000)
  assert.equal(lines[0].stockQuantity, 10)
  assert.equal(lines[0].availability, 'IN_STOCK')
  assert.equal(lines[0].warrantyMonths, 36)

  assert.equal(lines[1].unitPrice, 50000)
  assert.equal(lines[1].stockQuantity, 1)
  assert.equal(lines[1].availability, 'NEED_ORDER')

  assert.equal(lines[2].lineType, 'CUSTOM')
  assert.equal(lines[2].availability, 'CUSTOM')
  assert.equal(lines[2].productId, null)
  assert.equal(lines[2].spec, '24GB GDDR7')
  assert.equal(quote.subtotal, 30600000)

  const otherSale = await createUser('sale2@test.com', 'SALE')
  const second = await createQuote(otherSale, quoteJson([customLine]))
  assert.equal(second.quoteCode, 'BG' + day + '-0002')

  const list = await get('/api/admin/quotes?status=DRAFT&keyword=0987654321&page=0&size=10', sale)
  expectStatus(list, 200)
  assert.equal(list.body.totalElements, 2)
  assert.equal(list.body.items[0].quoteCode, 'BG' + day + '-0002')
  assert.equal(list.body.items[0].createdBy, 'User sale2@test.com')
  assert.equal(list.body.items[1].customerName, 'Tran Van B')

  const detail = await get('/api/admin/quotes/' + quote.id, admin)
  expectStatus(detail, 200)
  assert.equal(detail.body.lines.length, 3)
})

test('dòng hàng trong kho lấy bảo hành từ sản phẩm', async () => {
  await updateProduct(cpu, { warranty_months: 24 })
  const quote = await createQuote(sale, quoteJson([plainLine(cpu, 1)]))
  assert.equal(quote.lines[0].warrantyMonths, 24)
})

test('thông tin khách sai thì bị từ chối', async () => {
  await expectRejected(customerJson('A', '0987654321', [customLine]))
  await expectRejected(customerJson('N'.repeat(101), '0987654321', [customLine]))
  await expectRejected(customerJson('Anh Ba', 'abc', [customLine]))
  await expectRejected(customerJson('Anh Ba', '', [customLine]))
  await expectRejected({ customerName: 'Anh Ba', lines: [customLine] })
  await expectRejected({ ...customerJson('Anh Ba', '0987654321', [customLine]), note: 'n'.repeat(1001) })
})

test('số điện thoại được lưu không có khoảng trắng', async () => {
  const quote = await createQuote(sale, customerJson('Anh Ba', '0912 345 678', [customLine]))
  assert.equal(quote.customerPhone, '0912345678')
})

test('dòng báo giá sai thì bị từ chối', async () => {
  await expectRejected(customerJson('Anh Ba', '0987654321', [plainLine(cpu, 1000)]))
  await expectRejected(customerJson('Anh Ba', '0987654321', [{ lineType: 'CUSTOM', name: 'Day', quantity: 1, unitPrice: 0 }]))
  await expectRejected(customerJson('Anh Ba', '0987654321', [{ lineType: 'CUSTOM', name: 'Day', quantity: 1, unitPrice: 1000000001 }]))
  await expectRejected(customerJson('Anh Ba', '0987654321', [plainLine(cpu, 1), plainLine(cpu, 2)]))
  await expectRejected(customerJson('Anh Ba', '0987654321', new Array(101).fill(customLine)))
  await updateProduct(ram, { is_active: false })
  await expectRejected(customerJson('Anh Ba', '0987654321', [plainLine(ram, 1)]))
})

test('hạn báo giá quá xa thì bị từ chối', async () => {
  await expectRejected(quoteJson([customLine], withoutMillis(addDays(new Date(), 91))))
})

test('không dùng giá do trình duyệt gửi cho hàng trong kho', async () => {
  const quote = await createQuote(sale, quoteJson([stockLine(cpu, 1, 1)]))
  assert.equal(quote.lines[0].unitPrice, 100000)
})

test('giữ giá đã báo cho tới khi đổi số lượng', async () => {
  const quote = await createQuote(sale, quoteJson([plainLine(cpu, 1)]))
  await updateProduct(cpu, { product_price: 120000 })
  const same = await editQuote(quote.id, quoteJson([plainLine(cpu, 1)]))
  assert.equal(same.lines[0].unitPrice, 100000)
  const changed = await editQuote(quote.id, quoteJson([plainLine(cpu, 2)]))
  assert.equal(changed.lines[0].unitPrice, 120000)
})

test('bỏ liên kết khách hàng', async () => {
  const member = await createUser('linked@test.com', 'MEMBER')
  const quote = await createQuote(sale, { customerId: member.user_id, ...customerJson('Anh Ba', '0987654321', [customLine]) })
  assert.equal(quote.customerId, member.user_id)
  const edited = await editQuote(quote.id, { customerId: null, customerName: 'Chi Tu' })
  assert.equal(edited.customerId, null)
})

test('báo giá không đụng tới tồn kho', async () => {
  const quote = await createDefaultQuote()
  await sendQuote(quote.id)
  await editQuote(quote.id, quoteJson([stockLine(cpu, 8)]))
  expectStatus(await post('/api/admin/quotes/' + quote.id + '/cancel', sale), 200)
  assert.equal(await stockOf(cpu), 10)
  assert.equal(await stockOf(ram), 1)
  assert.equal((await db.findOne('SELECT COUNT(*) AS total FROM stock_movement'))!.total, 0)
})

test('sửa báo giá đã gửi giữ nguyên link', async () => {
  const quote = await createDefaultQuote()
  assert.equal((await sendQuote(quote.id)).body.status, 'SENT')

  const edited = await editQuote(quote.id, { customerName: 'Tran Van C', lines: [customLine] })
  assert.equal(edited.status, 'SENT')
  assert.equal(edited.shareToken, quote.shareToken)
  assert.equal(edited.customerName, 'Tran Van C')
  assert.equal(edited.customerPhone, '0987654321')
  assert.equal(edited.lines.length, 1)
  assert.equal(edited.subtotal, 30000000)

  const view = await get('/api/quotes/view/' + quote.shareToken, null)
  expectStatus(view, 200)
  assert.equal(view.body.customerName, 'Tran Van C')

  const cancelled = await post('/api/admin/quotes/' + quote.id + '/cancel', sale)
  expectStatus(cancelled, 200)
  assert.equal(cancelled.body.status, 'CANCELLED')
  expectStatus(await patch('/api/admin/quotes/' + quote.id, sale, { customerName: 'Khac' }), 409)
})

test('báo giá hết hạn có thể gia hạn', async () => {
  const quote = await createDefaultQuote()
  await sendQuote(quote.id)
  await setExpired(quote.id)

  const detail = await get('/api/admin/quotes/' + quote.id, sale)
  expectStatus(detail, 200)
  assert.equal(detail.body.status, 'EXPIRED')
  assert.equal(detail.body.expired, true)

  const list = await get('/api/admin/quotes?status=EXPIRED', sale)
  expectStatus(list, 200)
  assert.equal(list.body.totalElements, 1)

  const url = '/api/admin/quotes/' + quote.id
  expectStatus(await patch(url, sale, { note: 'Gia moi' }), 400)
  expectStatus(await patch(url, sale, { validUntil: withoutMillis(addMinutes(new Date(), -60)) }), 400)

  const extended = await editQuote(quote.id, { validUntil: withoutMillis(addDays(new Date(), 5)) })
  assert.equal(extended.status, 'SENT')
  assert.equal(extended.expired, false)
  assert.equal(extended.shareToken, quote.shareToken)
})

test('trang báo giá công khai giấu thông tin nội bộ', async () => {
  const quote = await createDefaultQuote()
  await sendQuote(quote.id)
  const result = await get('/api/quotes/view/' + quote.shareToken, null)
  expectStatus(result, 200)
  const view = result.body
  assert.equal(view.quoteCode, quote.quoteCode)
  assert.equal(view.expired, false)
  assert.equal(view.lines.length, 3)
  assert.equal(view.lines[0].availability, 'IN_STOCK')
  for (const name of ['createdBy', 'id', 'note', 'customerId', 'shareToken']) {
    assert.equal(name in view, false)
  }
  const body = result.raw.toString('utf8')
  for (const text of ['sale@test.com', 'User sale', 'purchasePrice', 'email', 'Bao gia noi bo']) {
    assert.equal(body.includes(text), false)
  }

  await setExpired(quote.id)
  const expired = await get('/api/quotes/view/' + quote.shareToken, null)
  expectStatus(expired, 200)
  assert.equal(expired.body.expired, true)
  assert.equal(expired.body.status, 'EXPIRED')
})

test('dòng báo giá có ảnh sản phẩm', async () => {
  await db.insert('images', { product_id: cpu.product_id, img_url: '/demo/cpu.svg' })
  const quote = await createQuote(sale, quoteJson([stockLine(cpu, 1), customLine]))
  assert.equal(quote.lines[0].imageUrl, '/demo/cpu.svg')
  assert.equal(quote.lines[1].imageUrl, null)

  const detail = await get('/api/admin/quotes/' + quote.id, sale)
  expectStatus(detail, 200)
  assert.equal(detail.body.lines[0].imageUrl, '/demo/cpu.svg')

  await sendQuote(quote.id)
  const view = await get('/api/quotes/view/' + quote.shareToken, null)
  expectStatus(view, 200)
  assert.equal(view.body.lines[0].imageUrl, '/demo/cpu.svg')
  assert.equal(view.body.lines[1].imageUrl, null)
})

test('link không tồn tại trả về 404', async () => {
  const quote = await createDefaultQuote()
  expectStatus(await get('/api/quotes/view/khong-co-token-nay', null), 404)
  expectStatus(await get('/api/quotes/view/' + quote.shareToken, null), 404)
  expectStatus(await get('/api/admin/quotes/99999', sale), 404)
})

test('chỉ lên đơn được từ báo giá còn mở', async () => {
  const draftId = (await createDefaultQuote()).id
  await markOrdered(draftId)
  assert.equal((await get('/api/admin/quotes/' + draftId, sale)).body.status, 'ORDERED')
  await assert.rejects(markOrdered(draftId), AppException)
  expectStatus(await patch('/api/admin/quotes/' + draftId, sale, { note: 'x' }), 409)
  expectStatus(await post('/api/admin/quotes/' + draftId + '/cancel', sale), 409)

  const expiredId = (await createDefaultQuote()).id
  await sendQuote(expiredId)
  await setExpired(expiredId)
  await assert.rejects(markOrdered(expiredId), AppException)

  const cancelledId = (await createDefaultQuote()).id
  expectStatus(await post('/api/admin/quotes/' + cancelledId + '/cancel', sale), 200)
  await assert.rejects(markOrdered(cancelledId), AppException)
})

test('kỹ thuật viên và khách không vào được báo giá', async () => {
  const quote = await createDefaultQuote()
  const url = '/api/admin/quotes/' + quote.id
  const member = await createUser('member@test.com', 'MEMBER')
  expectStatus(await get('/api/admin/quotes', tech), 403)
  expectStatus(await get(url, tech), 403)
  expectStatus(await post('/api/admin/quotes', tech, quoteJson([customLine])), 403)
  expectStatus(await patch(url, tech, { note: 'x' }), 403)
  expectStatus(await post(url + '/send', tech), 403)
  expectStatus(await post(url + '/cancel', tech), 403)
  expectStatus(await get('/api/admin/quotes', member), 403)
  expectStatus(await get('/api/admin/quotes', null), 401)
  expectStatus(await get('/api/admin/quotes', admin), 200)
})

test('job chuyển báo giá đã gửi quá hạn sang hết hạn', async () => {
  const quote = await createDefaultQuote()
  await sendQuote(quote.id)
  await setExpired(quote.id)
  await expireQuotes()
  assert.equal((await db.findOne('SELECT status FROM quote WHERE quote_id = ?', [quote.id]))!.status, 'EXPIRED')
})
