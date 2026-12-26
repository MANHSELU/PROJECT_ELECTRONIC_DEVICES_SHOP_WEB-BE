import assert from 'node:assert/strict'
import { test } from 'node:test'
import bcrypt from 'bcryptjs'
import { createUser, db, expectStatus, findById, get, outbox, PASSWORD, patch, post, send, useApi } from './helpers.ts'

useApi()

function loginBody(email: string, password: string) {
  return { email: email, password: password }
}

test('API cần đăng nhập trả 401 khi không có cookie', async () => {
  expectStatus(await get('/api/cart', null), 401)
  expectStatus(await get('/api/orders', null), 401)
  expectStatus(await get('/api/admin/dashboard', null), 401)
  expectStatus(await get('/api/notifications', null), 401)
  expectStatus(await get('/api/profile', null), 401)
})

test('token sai trả 401', async () => {
  const { app } = await import('../src/app.ts')
  const server = app.listen(0)
  await new Promise((resolve) => server.once('listening', resolve))
  const address = server.address() as { port: number }
  const response = await fetch('http://127.0.0.1:' + address.port + '/api/cart', { headers: { Cookie: 'token=abc.def.ghi' } })
  assert.equal(response.status, 401)
  await response.text()
  server.closeAllConnections()
  server.close()
})

test('khách không gọi được API quản trị', async () => {
  const member = await createUser('member@test.com', 'MEMBER')
  expectStatus(await get('/api/admin/dashboard', member), 403)
  expectStatus(await get('/api/admin/users', member), 403)
  expectStatus(await get('/api/admin/orders', member), 403)
  expectStatus(await get('/api/admin/vouchers', member), 403)
  expectStatus(await get('/api/admin/settings', member), 403)
  expectStatus(await post('/api/admin/categories', member, { name: 'X' }), 403)
})

test('admin không dùng được giỏ hàng của khách', async () => {
  const admin = await createUser('admin@test.com', 'ADMIN')
  expectStatus(await get('/api/cart', admin), 403)
})

test('đăng nhập đúng thì đặt cookie token', async () => {
  await createUser('login@test.com', 'MEMBER')
  const result = await post('/api/login', null, loginBody('login@test.com', PASSWORD))
  expectStatus(result, 200)
  assert.equal(result.body.message, 'Login successfully')
  const cookie = result.headers.get('set-cookie') ?? ''
  assert.ok(cookie.startsWith('token='))
  assert.ok(cookie.includes('HttpOnly'))
})

test('đăng nhập sai mật khẩu trả 400', async () => {
  await createUser('wrong@test.com', 'MEMBER')
  expectStatus(await post('/api/login', null, loginBody('wrong@test.com', 'Sai@1234')), 400)
})

test('đăng nhập email không tồn tại trả 400', async () => {
  expectStatus(await post('/api/login', null, loginBody('none@test.com', 'Test@1234')), 400)
})

test('tài khoản bị khóa không đăng nhập được', async () => {
  const banned = await createUser('banned@test.com', 'MEMBER')
  await db.execute("UPDATE users SET status = 'BANNED' WHERE user_id = ?", [banned.user_id])
  expectStatus(await post('/api/login', null, loginBody('banned@test.com', PASSWORD)), 400)
})

test('đăng xuất thì xóa cookie', async () => {
  const result = await post('/api/logout', null)
  expectStatus(result, 200)
  assert.ok((result.headers.get('set-cookie') ?? '').includes('Max-Age=0'))
})

test('token lấy từ đăng nhập dùng được ở API cần đăng nhập', async () => {
  await createUser('flow@test.com', 'MEMBER')
  const login = await post('/api/login', null, loginBody('flow@test.com', PASSWORD))
  const cookie = login.headers.get('set-cookie') ?? ''
  const token = cookie.substring('token='.length, cookie.indexOf(';'))
  const { readTokenEmail } = await import('../src/middleware/auth.ts')
  const email = readTokenEmail(token)
  assert.equal(email, 'flow@test.com')
  expectStatus(await send('GET', '/api/cart', { email: email }), 200)
})

test('mật khẩu băm kiểu $2a$ của Spring vẫn đăng nhập được', async () => {
  const user = await createUser('spring@test.com', 'MEMBER')
  const hash = (await bcrypt.hash(PASSWORD, 10)).replace('$2b$', '$2a$')
  await db.execute('UPDATE users SET password = ? WHERE user_id = ?', [hash, user.user_id])
  expectStatus(await post('/api/login', null, loginBody('spring@test.com', PASSWORD)), 200)
})

test('đăng nhập sai 5 lần thì bị chặn 429', async () => {
  await createUser('limit@test.com', 'MEMBER')
  for (let i = 0; i < 5; i++) {
    expectStatus(await post('/api/login', null, loginBody('limit@test.com', 'Sai@1234')), 400)
  }
  expectStatus(await post('/api/login', null, loginBody('limit@test.com', PASSWORD)), 429)
})

test('đăng ký, xác thực rồi đăng nhập', async () => {
  const account = { username: 'Nguyen An', email: 'new@test.com', password: PASSWORD, confirmPassword: PASSWORD }
  expectStatus(await post('/api/register', null, { ...account, email: 'sai' }), 400)
  expectStatus(await post('/api/register', null, { ...account, confirmPassword: 'Khac@1234' }), 400)
  expectStatus(await post('/api/register', null, account), 201)
  expectStatus(await post('/api/register', null, account), 400)
  expectStatus(await post('/api/login', null, loginBody('new@test.com', PASSWORD)), 400)
  const user = await db.findOne('SELECT * FROM users WHERE email = ?', ['new@test.com'])
  assert.equal(user?.role, null)
  assert.equal(outbox.length, 1)
  assert.ok(outbox[0].html.includes('/api/verify?token=' + user?.token))
  expectStatus(await get('/api/verify?token=sai', null), 400)
  expectStatus(await get('/api/verify', null), 400)
  const verified = await get('/api/verify?token=' + user?.token, null)
  expectStatus(verified, 302)
  assert.ok((verified.headers.get('location') ?? '').endsWith('/common/login?verified=true'))
  expectStatus(await post('/api/login', null, loginBody('new@test.com', PASSWORD)), 200)
})

test('quên mật khẩu bằng OTP', async () => {
  const user = await createUser('otp@test.com', 'MEMBER')
  expectStatus(await post('/api/sendOTP', null, { email: 'none@test.com' }), 400, 1002)
  expectStatus(await post('/api/sendOTP', null, { email: 'otp@test.com' }), 200)
  expectStatus(await post('/api/sendOTP', null, { email: 'otp@test.com' }), 400, 1002)
  const saved = await findById('users', 'user_id', user.user_id)
  assert.match(saved.otp, /^[0-9]{6}$/)
  assert.ok(saved.otp_craeted_at)
  assert.ok(outbox[0].html.includes(saved.otp))
  const body = { email: 'otp@test.com', otp: 'sai', newPass: 'Moi@12345', confirmNewPass: 'Moi@12345' }
  expectStatus(await patch('/api/resetPass', null, body), 400, 1002)
  expectStatus(await patch('/api/resetPass', null, { ...body, otp: saved.otp }), 200)
  expectStatus(await patch('/api/resetPass', null, { ...body, otp: saved.otp }), 400, 1002)
  expectStatus(await post('/api/login', null, loginBody('otp@test.com', 'Moi@12345')), 200)
})

test('nhập sai OTP 5 lần thì OTP bị hủy', async () => {
  const user = await createUser('otp@test.com', 'MEMBER')
  await post('/api/sendOTP', null, { email: 'otp@test.com' })
  const body = { email: 'otp@test.com', otp: 'sai', newPass: 'Moi@12345', confirmNewPass: 'Moi@12345' }
  for (let i = 0; i < 4; i++) {
    expectStatus(await patch('/api/resetPass', null, body), 400, 1002)
  }
  expectStatus(await patch('/api/resetPass', null, body), 400, 10000)
  assert.equal((await findById('users', 'user_id', user.user_id)).otp, null)
})

test('đổi mật khẩu', async () => {
  const member = await createUser('change@test.com', 'MEMBER')
  const body = { oldPassword: PASSWORD, newPassword: 'Moi@12345', newPasswordConfirm: 'Moi@12345' }
  expectStatus(await patch('/api/changePass', member, { ...body, oldPassword: 'Sai@1234' }), 404)
  expectStatus(await patch('/api/changePass', member, { ...body, newPassword: PASSWORD }), 404)
  expectStatus(await patch('/api/changePass', member, { ...body, newPasswordConfirm: 'x' }), 404)
  expectStatus(await patch('/api/changePass', member, body), 204)
  expectStatus(await post('/api/login', null, loginBody('change@test.com', 'Moi@12345')), 200)
})

test('đăng nhập Google khi chưa cấu hình', async () => {
  const config = await get('/api/auth/google/config', null)
  assert.equal(config.body.clientId, '')
  const result = await post('/api/auth/google', null, { idToken: 'abc' })
  expectStatus(result, 400)
  assert.equal(result.body.message, 'Đăng nhập Google chưa được cấu hình')
})
