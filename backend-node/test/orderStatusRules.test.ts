import assert from 'node:assert/strict'
import { test } from 'node:test'
import { isValidPhone, isValidTransition } from '../src/utils/orderStatusRules.ts'

test('các bước chuyển trạng thái hợp lệ', () => {
  assert.equal(isValidTransition('PENDING', 'READY'), true)
  assert.equal(isValidTransition('READY', 'SHIPPING'), true)
  assert.equal(isValidTransition('SHIPPING', 'DELIVERED'), true)
  assert.equal(isValidTransition('PENDING', 'CANCELLED'), true)
  assert.equal(isValidTransition('READY', 'CANCELLED'), true)
})

test('các bước chuyển trạng thái không hợp lệ', () => {
  assert.equal(isValidTransition('PENDING', 'SHIPPING'), false)
  assert.equal(isValidTransition('SHIPPING', 'PENDING'), false)
  assert.equal(isValidTransition('DELIVERED', 'PENDING'), false)
  assert.equal(isValidTransition('CANCELLED', 'READY'), false)
  assert.equal(isValidTransition('PENDING', null), false)
})

test('các bước chuyển trạng thái của đơn tại quầy', () => {
  assert.equal(isValidTransition('PENDING', 'WAITING_STOCK'), true)
  assert.equal(isValidTransition('PENDING', 'WAITING_ASSEMBLY'), true)
  assert.equal(isValidTransition('WAITING_STOCK', 'WAITING_ASSEMBLY'), true)
  assert.equal(isValidTransition('WAITING_STOCK', 'READY'), true)
  assert.equal(isValidTransition('WAITING_STOCK', 'CANCELLED'), true)
  assert.equal(isValidTransition('WAITING_ASSEMBLY', 'ASSEMBLING'), true)
  assert.equal(isValidTransition('WAITING_ASSEMBLY', 'CANCELLED'), true)
  assert.equal(isValidTransition('ASSEMBLING', 'READY'), true)
  assert.equal(isValidTransition('ASSEMBLING', 'WAITING_STOCK'), true)
  assert.equal(isValidTransition('ASSEMBLING', 'CANCELLED'), true)
  assert.equal(isValidTransition('READY', 'DELIVERED'), true)
  assert.equal(isValidTransition('WAITING_STOCK', 'ASSEMBLING'), false)
  assert.equal(isValidTransition('WAITING_STOCK', 'SHIPPING'), false)
  assert.equal(isValidTransition('WAITING_ASSEMBLY', 'READY'), false)
  assert.equal(isValidTransition('WAITING_ASSEMBLY', 'WAITING_STOCK'), false)
  assert.equal(isValidTransition('ASSEMBLING', 'DELIVERED'), false)
  assert.equal(isValidTransition('READY', 'WAITING_STOCK'), false)
  assert.equal(isValidTransition('READY', 'PENDING'), false)
  assert.equal(isValidTransition('SHIPPING', 'READY'), true)
  assert.equal(isValidTransition('SHIPPING', 'CANCELLED'), true)
  assert.equal(isValidTransition('DELIVERED', 'CANCELLED'), false)
  assert.equal(isValidTransition('CANCELLED', 'WAITING_STOCK'), false)
})

test('số điện thoại hợp lệ', () => {
  assert.equal(isValidPhone('0912345678'), true)
  assert.equal(isValidPhone('912345678'), false)
  assert.equal(isValidPhone('09123456789'), false)
  assert.equal(isValidPhone('09123abc78'), false)
  assert.equal(isValidPhone(null), false)
})
