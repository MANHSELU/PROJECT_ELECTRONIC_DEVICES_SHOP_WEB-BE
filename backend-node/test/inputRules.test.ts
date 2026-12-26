import assert from 'node:assert/strict'
import { test } from 'node:test'
import { AppException } from '../src/errors/AppException.ts'
import { optionalText, requireMoney, requirePhone, requirePositiveMoney, requireQuantity, requireText, requireTotal } from '../src/utils/inputRules.ts'

test('chữ được cắt khoảng trắng và giới hạn độ dài', () => {
  assert.equal(requireText('  An  ', 'Ten', 2, 3), 'An')
  assert.throws(() => requireText('A', 'Ten', 2, 3), AppException)
  assert.throws(() => requireText('Anna', 'Ten', 2, 3), AppException)
  assert.throws(() => requireText(null, 'Ten', 2, 3), AppException)
  assert.equal(optionalText('   ', 'Ghi chu', 5), null)
  assert.equal(optionalText('abcde', 'Ghi chu', 5), 'abcde')
  assert.throws(() => optionalText('abcdef', 'Ghi chu', 5), AppException)
})

test('số điện thoại gồm 10 số và bắt đầu bằng 0', () => {
  assert.equal(requirePhone('0912 345 678'), '0912345678')
  assert.throws(() => requirePhone('091234567'), AppException)
  assert.throws(() => requirePhone('1912345678'), AppException)
  assert.throws(() => requirePhone('abc'), AppException)
  assert.throws(() => requirePhone(null), AppException)
})

test('số lượng và số tiền có giới hạn', () => {
  assert.doesNotThrow(() => requireQuantity(999, 999, 'So luong'))
  assert.throws(() => requireQuantity(1000, 999, 'So luong'), AppException)
  assert.throws(() => requireQuantity(0, 999, 'So luong'), AppException)
  assert.throws(() => requireQuantity(null, 999, 'So luong'), AppException)

  assert.doesNotThrow(() => requireMoney(0, 'Tien'))
  assert.doesNotThrow(() => requireMoney(1000000000, 'Tien'))
  assert.throws(() => requireMoney(1000000001, 'Tien'), AppException)
  assert.throws(() => requireMoney(-1, 'Tien'), AppException)
  assert.throws(() => requireMoney(10.5, 'Tien'), AppException)
  assert.throws(() => requireMoney(null, 'Tien'), AppException)
  assert.throws(() => requirePositiveMoney(0, 'Gia'), AppException)

  assert.doesNotThrow(() => requireTotal(10000000000))
  assert.throws(() => requireTotal(10000000001), AppException)
})
