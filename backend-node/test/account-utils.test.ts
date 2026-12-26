import assert from 'node:assert/strict'
import { test } from 'node:test'
import { getGoogleEmail, getGoogleName, isAudienceValid, isEmailVerified, parseGoogleToken } from '../src/utils/googleTokenChecker.ts'
import { clearFailures, isBlocked, recordFailure } from '../src/utils/loginAttemptLimiter.ts'
import { isValidPassword } from '../src/utils/password.ts'

const GOOD_JSON = '{"aud":"my-client","email":"a@gmail.com","email_verified":"true","name":"An Nguyen"}'

test('Google: aud trùng client id', () => {
  assert.equal(isAudienceValid(parseGoogleToken(GOOD_JSON), 'my-client'), true)
})

test('Google: aud sai hoặc client id trống', () => {
  const data = parseGoogleToken(GOOD_JSON)
  assert.equal(isAudienceValid(data, 'other-client'), false)
  assert.equal(isAudienceValid(data, ''), false)
  assert.equal(isAudienceValid(data, null), false)
})

test('Google: email_verified là chuỗi hoặc boolean', () => {
  assert.equal(isEmailVerified(parseGoogleToken(GOOD_JSON)), true)
  assert.equal(isEmailVerified(parseGoogleToken('{"email_verified":true}')), true)
  assert.equal(isEmailVerified(parseGoogleToken('{"email_verified":"false"}')), false)
  assert.equal(isEmailVerified(parseGoogleToken('{}')), false)
})

test('Google: email và tên', () => {
  const data = parseGoogleToken(GOOD_JSON)
  assert.equal(getGoogleEmail(data), 'a@gmail.com')
  assert.equal(getGoogleName(data), 'An Nguyen')
})

test('Google: không có tên thì lấy phần đầu email', () => {
  assert.equal(getGoogleName(parseGoogleToken('{"email":"bob@gmail.com"}')), 'bob')
})

test('Google: JSON sai trả null', () => {
  assert.equal(parseGoogleToken('not json'), null)
  assert.equal(parseGoogleToken(''), null)
  assert.equal(parseGoogleToken(null), null)
  assert.equal(isEmailVerified(null), false)
})

test('giới hạn đăng nhập: chặn sau 5 lần sai', () => {
  for (let i = 0; i < 4; i++) {
    recordFailure('a@x.com')
  }
  assert.equal(isBlocked('a@x.com'), false)
  recordFailure('a@x.com')
  assert.equal(isBlocked('a@x.com'), true)
})

test('giới hạn đăng nhập: xóa bộ đếm', () => {
  for (let i = 0; i < 5; i++) {
    recordFailure('b@x.com')
  }
  clearFailures('b@x.com')
  assert.equal(isBlocked('b@x.com'), false)
})

test('mật khẩu: hợp lệ', () => {
  assert.equal(isValidPassword('Abcdef1#'), true)
})

test('mật khẩu: quá ngắn', () => {
  assert.equal(isValidPassword('Abc1#'), false)
})

test('mật khẩu: thiếu chữ hoa', () => {
  assert.equal(isValidPassword('abcdef1#'), false)
})

test('mật khẩu: thiếu chữ thường', () => {
  assert.equal(isValidPassword('ABCDEF1#'), false)
})

test('mật khẩu: thiếu số', () => {
  assert.equal(isValidPassword('Abcdefg#'), false)
})

test('mật khẩu: thiếu ký tự đặc biệt', () => {
  assert.equal(isValidPassword('Abcdefg1'), false)
})

test('mật khẩu: null', () => {
  assert.equal(isValidPassword(null), false)
})
