import { randomUUID } from 'node:crypto'
import { config } from '../config.ts'
import { findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { createToken } from '../middleware/auth.ts'
import { getGoogleEmail, getGoogleName, isAudienceValid, isEmailVerified, parseGoogleToken } from '../utils/googleTokenChecker.ts'
import { hashPassword } from '../utils/password.ts'

const TOKENINFO_URL = 'https://oauth2.googleapis.com/tokeninfo?id_token='

export function getGoogleClientId(): string {
  return config.googleClientId
}

async function callGoogle(idToken: string): Promise<string | null> {
  try {
    const response = await fetch(TOKENINFO_URL + encodeURIComponent(idToken))
    if (response.status !== 200) {
      return null
    }
    return await response.text()
  } catch (error) {
    return null
  }
}

async function findOrCreateUser(email: string, name: string | null): Promise<Row> {
  const user = await findOne('SELECT * FROM users WHERE email = ?', [email])
  if (user !== null) {
    return user
  }
  const newUser = {
    email: email,
    user_name: name,
    password: await hashPassword(randomUUID()),
    role: 'MEMBER',
    is_account_enabled: true,
    status: 'ACTIVE',
    otp_attempts: 0,
  }
  await insert('users', newUser)
  return newUser
}

export async function loginWithGoogle(idToken: string | null): Promise<string> {
  if (getGoogleClientId().trim() === '') {
    throw new AppException('GOOGLE_NOT_CONFIGURED')
  }
  if (idToken === null || idToken.trim() === '') {
    throw new AppException('GOOGLE_TOKEN_INVALID')
  }
  const data = parseGoogleToken(await callGoogle(idToken))
  if (!isAudienceValid(data, getGoogleClientId())) {
    throw new AppException('GOOGLE_TOKEN_INVALID')
  }
  if (!isEmailVerified(data)) {
    throw new AppException('GOOGLE_EMAIL_NOT_VERIFIED')
  }
  const email = getGoogleEmail(data)
  if (email === null || email.trim() === '') {
    throw new AppException('GOOGLE_TOKEN_INVALID')
  }
  const user = await findOrCreateUser(email, getGoogleName(data))
  if (user.status === 'BANNED') {
    throw new AppException('USER_BANNED')
  }
  return createToken(user.email)
}
