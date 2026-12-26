import { randomInt, randomUUID } from 'node:crypto'
import { config } from '../config.ts'
import { execute, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { createToken } from '../middleware/auth.ts'
import { addMinutes, now, toDateTimeText } from '../utils/dates.ts'
import { MAX_NAME, MIN_NAME, requireText } from '../utils/inputRules.ts'
import { clearFailures, isBlocked, recordFailure } from '../utils/loginAttemptLimiter.ts'
import { hashPassword, isValidPassword, matchPassword } from '../utils/password.ts'
import { sendOtpEmail, sendVerifyEmail } from './emailService.ts'

const VERIFY_MINUTES = 30
const OTP_MINUTES = 2
const MAX_OTP_ATTEMPTS = 5
const VERIFY_SUBJECT = 'Account verification, Click on the link to verify your account: '

export interface RegisterRequest {
  username: string
  email: string
  password: string
  confirmPassword: string
}

export interface ResetPassRequest {
  email: string | null
  otp: string | null
  newPass: string | null
  confirmNewPass: string | null
}

export interface ChangePassRequest {
  oldPassword: string | null
  newPassword: string | null
  newPasswordConfirm: string | null
}

async function findByEmail(email: string | null): Promise<Row | null> {
  return await findOne('SELECT * FROM users WHERE email = ?', [email])
}

function isPast(time: string): boolean {
  return new Date(time).getTime() < Date.now()
}

function verifyLink(token: string): string {
  return config.backendUrl + '/api/verify?token=' + token
}

async function sendNewVerifyLink(user: Row, email: string): Promise<void> {
  const token = randomUUID()
  await execute('UPDATE users SET token = ?, token_created_at = ?, token_expired_at = ? WHERE user_id = ?', [
    token,
    now(),
    toDateTimeText(addMinutes(new Date(), VERIFY_MINUTES)),
    user.user_id,
  ])
  await sendVerifyEmail(email, VERIFY_SUBJECT, verifyLink(token))
}

export async function login(email: string, password: string): Promise<string> {
  if (isBlocked(email)) {
    throw new AppException('TOO_MANY_LOGIN_ATTEMPTS')
  }
  const user = await findByEmail(email)
  if (user === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  if (!(await matchPassword(password, user.password))) {
    recordFailure(email)
    throw new AppException('INVALID_PASSWORD')
  }
  if (user.is_account_enabled !== true) {
    if (user.token === null || user.token_expired_at === null || isPast(user.token_expired_at)) {
      await sendNewVerifyLink(user, email)
      throw new AppException('USER_NOT_ENABLED')
    }
    throw new AppException('USER_NOT_ENABLED_NOT_EXPIRED')
  }
  if (user.status === 'BANNED') {
    throw new AppException('USER_BANNED')
  }
  clearFailures(email)
  return createToken(user.email)
}

export async function register(request: RegisterRequest): Promise<void> {
  requireText(request.username, 'Họ tên', MIN_NAME, MAX_NAME)
  requireText(request.email, 'Email', 5, MAX_NAME)
  await transaction(async () => {
    if ((await findByEmail(request.email)) !== null) {
      throw new AppException('USER_EXISTED')
    }
    if (request.confirmPassword !== request.password) {
      throw new AppException('INVALID_CONFIRM_PASSWORD')
    }
    if (!isValidPassword(request.password)) {
      throw new AppException('INVALID_PASSWORD_SYNTAX')
    }
    const token = randomUUID()
    await insert('users', {
      user_name: request.username,
      email: request.email,
      password: await hashPassword(request.password),
      is_account_enabled: false,
      status: 'ACTIVE',
      token: token,
      token_created_at: now(),
      token_expired_at: toDateTimeText(addMinutes(new Date(), VERIFY_MINUTES)),
      otp_attempts: 0,
    })
    await sendVerifyEmail(request.email, VERIFY_SUBJECT, verifyLink(token))
  })
}

export async function verifyUser(token: string): Promise<void> {
  const user = await findOne('SELECT * FROM users WHERE token = ?', [token])
  if (user === null) {
    throw new AppException('VERIFY_LINK_INVALID')
  }
  if (user.is_account_enabled === true) {
    return
  }
  if (user.token_expired_at === null || isPast(user.token_expired_at)) {
    throw new AppException('VERIFY_LINK_EXPIRED')
  }
  await execute("UPDATE users SET is_account_enabled = true, role = 'MEMBER' WHERE user_id = ?", [user.user_id])
}

export async function sendOtp(email: string | null): Promise<void> {
  const user = await findByEmail(email)
  if (user === null || email === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  if (user.otp !== null && user.otp_expired_at !== null && !isPast(user.otp_expired_at)) {
    throw new AppException('OTP_EXISTED')
  }
  const otp = String(randomInt(0, 1000000)).padStart(6, '0')
  await sendOtpEmail(email, otp)
  await execute('UPDATE users SET otp = ?, otp_craeted_at = ?, otp_expired_at = ?, otp_attempts = 0 WHERE user_id = ?', [
    otp,
    now(),
    toDateTimeText(addMinutes(new Date(), OTP_MINUTES)),
    user.user_id,
  ])
}

async function clearOtp(userId: number): Promise<void> {
  await execute('UPDATE users SET otp = NULL, otp_craeted_at = NULL, otp_expired_at = NULL, otp_attempts = 0 WHERE user_id = ?', [userId])
}

async function countWrongAttempt(user: Row): Promise<void> {
  const attempts = (user.otp_attempts ?? 0) + 1
  if (attempts >= MAX_OTP_ATTEMPTS) {
    await clearOtp(user.user_id)
    throw new AppException('OTP_TOO_MANY_ATTEMPTS')
  }
  await execute('UPDATE users SET otp_attempts = ? WHERE user_id = ?', [attempts, user.user_id])
  throw new AppException('INVALID_OTP')
}

export async function resetPassword(request: ResetPassRequest): Promise<void> {
  const user = await findByEmail(request.email)
  if (user === null) {
    throw new AppException('USER_NOT_EXISTED')
  }
  if (user.otp === null || user.otp_expired_at === null || isPast(user.otp_expired_at)) {
    throw new AppException('INVALID_OTP')
  }
  if (request.otp !== user.otp) {
    await countWrongAttempt(user)
  }
  if (request.newPass === null || request.newPass !== request.confirmNewPass) {
    throw new AppException('INVALID_CONFIRM_PASSWORD')
  }
  if (!isValidPassword(request.newPass)) {
    throw new AppException('INVALID_PASSWORD_SYNTAX')
  }
  const password = await hashPassword(request.newPass)
  await transaction(async () => {
    await execute('UPDATE users SET password = ? WHERE user_id = ?', [password, user.user_id])
    await clearOtp(user.user_id)
  })
}

export async function changePassword(user: Row, request: ChangePassRequest): Promise<void> {
  if (request.oldPassword === null) {
    throw new AppException('INPUT_INVALID', 'Hãy nhập mật khẩu cũ')
  }
  if (!(await matchPassword(request.oldPassword, user.password))) {
    throw new AppException('OLD_PASS_IS_INVALID')
  }
  if (request.newPassword === null) {
    throw new AppException('INPUT_INVALID', 'Hãy nhập mật khẩu mới')
  }
  if (await matchPassword(request.newPassword, user.password)) {
    throw new AppException('PASS_IS_DUPLICATED')
  }
  if (request.newPassword !== request.newPasswordConfirm) {
    throw new AppException('NEW_PASS_IS_NOT_CONFIRMED')
  }
  if (!isValidPassword(request.newPassword)) {
    throw new AppException('INVALID_PASSWORD_SYNTAX')
  }
  await execute('UPDATE users SET password = ? WHERE user_id = ?', [await hashPassword(request.newPassword), user.user_id])
}
