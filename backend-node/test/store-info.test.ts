import assert from 'node:assert/strict'
import { beforeEach, test } from 'node:test'
import type { Row } from '../src/db.ts'
import { createCategory, createOrderWithStatus, createProduct, createUser, db, expectStatus, get, useApi } from './helpers.ts'

useApi()

let sale: Row
let member: Row
let cpu: Row

beforeEach(async () => {
  sale = await createUser('sale@test.com', 'SALE')
  member = await createUser('member@test.com', 'MEMBER')
  cpu = await createProduct('Ryzen 5', 'CPU-001', await createCategory('CPU'), 100000, 10)
})

test('trang sản phẩm có số tháng bảo hành', async () => {
  const url = '/api/products/' + cpu.product_id
  assert.equal((await get(url, null)).body.warrantyMonths, null)
  await db.execute('UPDATE products SET warranty_months = 36 WHERE product_id = ?', [cpu.product_id])
  assert.equal((await get(url, null)).body.warrantyMonths, 36)
})

test('lọc nguồn đơn tính trên mọi trang', async () => {
  for (let i = 0; i < 5; i++) {
    const order = await createOrderWithStatus(member, cpu, 1, 'READY')
    if (i < 2) {
      await db.execute("UPDATE orders SET source = 'STAFF' WHERE order_id = ?", [order.order_id])
    }
    if (i === 2) {
      await db.execute('UPDATE orders SET source = NULL WHERE order_id = ?', [order.order_id])
    }
  }
  const staff = (await get('/api/admin/orders?source=STAFF&size=1', sale)).body
  assert.equal(staff.totalElements, 2)
  assert.equal(staff.totalPages, 2)
  assert.equal(staff.items[0].source, 'STAFF')
  assert.equal((await get('/api/admin/orders?source=WEB', sale)).body.totalElements, 3)
  assert.equal((await get('/api/admin/orders', sale)).body.totalElements, 5)
  expectStatus(await get('/api/admin/orders?source=KHAC', sale), 400)
})
