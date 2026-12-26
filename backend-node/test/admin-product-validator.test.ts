import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AppException } from '../src/errors/AppException.ts'
import { readProductRequest, validateSentFields } from '../src/services/adminProductValidator.ts'

function check(body: Record<string, unknown>): void {
  validateSentFields(readProductRequest(body))
}

test('giá và tồn kho có giới hạn trên', () => {
  check({ price: 1000000000 })
  assert.throws(() => check({ price: 1000000001 }), AppException)
  assert.throws(() => check({ price: 0 }), AppException)
  assert.throws(() => check({ price: 10.5 }), AppException)
  check({ quantity: 100000 })
  assert.throws(() => check({ quantity: 100001 }), AppException)
})

test('độ dài chữ theo cột trong database', () => {
  assert.throws(() => check({ manufacturer: 'm'.repeat(101) }), AppException)
  assert.throws(() => check({ description: 'd'.repeat(256) }), AppException)
  check({ description: 'd'.repeat(255) })
})
