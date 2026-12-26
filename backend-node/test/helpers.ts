import { readFileSync } from 'node:fs'
import type { AddressInfo } from 'node:net'
import { after, before, beforeEach } from 'node:test'
import assert from 'node:assert/strict'
import mysql from 'mysql2/promise'
import type { Row } from '../src/db.ts'

process.loadEnvFile(new URL('../.env', import.meta.url))
const testDb = process.env.TEST_DB_NAME ?? 'sales_shop_node_test'
if (!testDb.startsWith('sales_shop_node_')) {
  throw new Error('Tên database test phải bắt đầu bằng sales_shop_node_')
}
process.env.NODE_ENV = 'test'
process.env.DB_NAME = testDb
process.env.JWT_SECRET = 'test-secret-test-secret-test-secret-123456'
process.env.VNPAY_TMN_CODE = ''
process.env.VNPAY_HASH_SECRET = ''
process.env.GOOGLE_CLIENT_ID = ''
process.env.SHOP_NAME = 'TestShop'
process.env.SHOP_BANK_OWNER = 'TEST SHOP'

const setup = await mysql.createConnection({
  host: process.env.DB_HOST,
  port: Number(process.env.DB_PORT),
  user: process.env.DB_USER,
  password: process.env.DB_PASSWORD,
  multipleStatements: true,
})
await setup.query('CREATE DATABASE IF NOT EXISTS ?? CHARACTER SET utf8mb4', [testDb])
await setup.query('USE ??', [testDb])
await setup.query('SET FOREIGN_KEY_CHECKS = 0;' + readFileSync(new URL('../database/schema.sql', import.meta.url), 'utf8') + '\nSET FOREIGN_KEY_CHECKS = 1')
await setup.end()

export const db = await import('../src/db.ts')
const { app } = await import('../src/app.ts')
const { createToken } = await import('../src/middleware/auth.ts')
const { testOutbox } = await import('../src/services/emailService.ts')
const { now } = await import('../src/utils/dates.ts')
const { hashPassword } = await import('../src/utils/password.ts')

export const PASSWORD = 'Test@1234'
export const outbox = testOutbox
const passwordHash = await hashPassword(PASSWORD)
let baseUrl = ''
let server: ReturnType<typeof app.listen>

export async function cleanDatabase(): Promise<void> {
  const tables = await db.findAll("SELECT table_name AS name FROM information_schema.tables WHERE table_schema = ? AND table_type = 'BASE TABLE'", [testDb])
  await db.transaction(async () => {
    await db.execute('SET FOREIGN_KEY_CHECKS = 0')
    for (const table of tables) {
      const row = await db.findOne('SELECT 1 AS used FROM ?? LIMIT 1', [table.name])
      if (row !== null) {
        await db.execute('TRUNCATE TABLE ??', [table.name])
      }
    }
    await db.execute('SET FOREIGN_KEY_CHECKS = 1')
  })
  testOutbox.length = 0
}

export function useApi(): void {
  before(async () => {
    server = app.listen(0)
    await new Promise((resolve) => server.once('listening', resolve))
    baseUrl = 'http://127.0.0.1:' + (server.address() as AddressInfo).port
  })
  beforeEach(cleanDatabase)
  after(async () => {
    server.closeAllConnections()
    server.close()
    await db.pool.end()
  })
}

export interface ApiResult {
  status: number
  body: any
  headers: Headers
  raw: Buffer
}

export async function send(method: string, url: string, user: Row | null, body?: unknown): Promise<ApiResult> {
  const headers: Record<string, string> = {}
  if (user !== null) {
    headers.Cookie = 'token=' + createToken(user.email)
  }
  let content: string | FormData | undefined
  if (body instanceof FormData) {
    content = body
  } else if (body !== undefined && body !== null) {
    headers['Content-Type'] = 'application/json'
    content = typeof body === 'string' ? body : JSON.stringify(body)
  }
  const response = await fetch(baseUrl + url, { method: method, headers: headers, body: content, redirect: 'manual' })
  const raw = Buffer.from(await response.arrayBuffer())
  let json: any = null
  try {
    json = JSON.parse(raw.toString('utf8'))
  } catch (error) {
    json = null
  }
  return { status: response.status, body: json, headers: response.headers, raw: raw }
}

export const get = (url: string, user: Row | null) => send('GET', url, user)
export const post = (url: string, user: Row | null, body?: unknown) => send('POST', url, user, body)
export const patch = (url: string, user: Row | null, body?: unknown) => send('PATCH', url, user, body)
export const put = (url: string, user: Row | null, body?: unknown) => send('PUT', url, user, body)
export const remove = (url: string, user: Row | null) => send('DELETE', url, user)

export function expectStatus(result: ApiResult, status: number, code?: number): void {
  assert.equal(result.status, status, JSON.stringify(result.body))
  if (code !== undefined) {
    assert.equal(result.body.code, code)
  }
}

export async function findById(table: string, idColumn: string, id: number): Promise<Row> {
  const row = await db.findOne('SELECT * FROM ?? WHERE ?? = ?', [table, idColumn, id])
  assert.ok(row)
  return row
}

export async function createUser(email: string, role: string): Promise<Row> {
  const id = await db.insert('users', {
    user_name: 'User ' + email,
    email: email,
    password: passwordHash,
    role: role,
    is_account_enabled: true,
    status: 'ACTIVE',
    phone: '0900000000',
    address: '1 Test Street',
    otp_attempts: 0,
  })
  return await findById('users', 'user_id', id)
}

export async function createCategory(name: string, parentId: number | null = null): Promise<Row> {
  const id = await db.insert('category', { category_name: name, slug: name.toLowerCase().replaceAll(' ', '-'), parent_id: parentId, sort_order: 0 })
  return await findById('category', 'category_id', id)
}

export async function createProduct(name: string, sku: string, category: Row, price: number, quantity: number): Promise<Row> {
  const id = await db.insert('products', {
    product_name: name,
    sku: sku,
    category_id: category.category_id,
    product_price: price,
    quantity: quantity,
    description: 'Mo ta ' + name,
    manufacturer: 'Generic',
    part_number: 'PN-' + sku,
    created_at: now(),
    is_active: true,
    min_order_qty: 1,
    sold_count: 0,
  })
  return await findById('products', 'product_id', id)
}

export async function addAttribute(product: Row, name: string, value: string): Promise<void> {
  await db.insert('product_attribute', { product_id: product.product_id, attr_name: name, attr_value: value })
}

export async function addPriceTier(product: Row, minQty: number, unitPrice: number): Promise<void> {
  await db.insert('price_tier', { product_id: product.product_id, min_qty: minQty, unit_price: unitPrice })
}

export async function stockOf(product: Row): Promise<number> {
  return (await findById('products', 'product_id', product.product_id)).quantity
}

export async function createOrderWithStatus(user: Row, product: Row, quantity: number, status: string): Promise<Row> {
  const id = await db.insert('orders', {
    user_id: user.user_id,
    status: status,
    source: 'WEB',
    payment_method: 'COD',
    payment_status: 'UNPAID',
    receiver_name: 'Nguoi Nhan',
    receiver_phone: '0901234567',
    shipping_address: '1 Duong Test',
    shipping_fee: 0,
    discount_amount: 0,
    deposit_amount: 0,
    needs_assembly: false,
    pickup_at_store: false,
    total_price: product.product_price * quantity,
    order_date: now(),
    created_at: now(),
    order_code: 'DH-TEST-' + process.hrtime.bigint(),
  })
  await db.insert('order_detail', {
    order_id: id,
    product_id: product.product_id,
    quantity: quantity,
    price: product.product_price,
    line_type: 'STOCK',
    fulfillment: 'RESERVED',
  })
  return await findById('orders', 'order_id', id)
}

export function orderJson(extra: Record<string, unknown> = {}): Record<string, unknown> {
  return { receiverName: 'Nguyen Van A', receiverPhone: '0912345678', shippingAddress: '12 Le Loi, Quan 1', paymentMethod: 'COD', ...extra }
}

export async function addToCart(user: Row, product: Row, quantity: number): Promise<void> {
  expectStatus(await post('/api/cart/items', user, { productId: product.product_id, quantity: quantity }), 200)
}

export async function withQuote(order: Record<string, any>): Promise<Record<string, any>> {
  if (order.quoteId !== undefined) {
    return order
  }
  let name = order.customerName ?? ''
  let phone = order.customerPhone ?? ''
  const customerId = order.customerId ?? null
  if (customerId !== null) {
    const customer = await findById('users', 'user_id', customerId)
    name = customer.user_name
    phone = customer.phone
  }
  const quoteId = await db.insert('quote', {
    quote_code: 'BGT-' + process.hrtime.bigint(),
    customer_id: customerId,
    customer_name: name,
    customer_phone: phone,
    status: 'SENT',
    valid_until: '2099-01-01T00:00:00',
    share_token: crypto.randomUUID(),
    subtotal: 0,
    created_at: now(),
    updated_at: now(),
  })
  const lines = order.lines ?? []
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i]
    let product: Row | null = null
    if (line.productId !== undefined && line.productId !== null) {
      product = await findById('products', 'product_id', line.productId)
    }
    await db.insert('quote_line', {
      quote_id: quoteId,
      line_type: line.lineType,
      quantity: line.quantity,
      product_id: product?.product_id ?? null,
      name: line.name ?? product?.product_name ?? null,
      spec: line.spec ?? null,
      unit_price: line.unitPrice ?? product?.product_price ?? null,
      sort_order: i,
    })
  }
  return { ...order, quoteId: quoteId }
}
