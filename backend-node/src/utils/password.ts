import bcrypt from 'bcryptjs'

const MIN_LENGTH = 8

export function isValidPassword(password: string | null | undefined): boolean {
  if (password === null || password === undefined || password.length < MIN_LENGTH) {
    return false
  }
  const hasUpper = /\p{Lu}/u.test(password)
  const hasLower = /\p{Ll}/u.test(password)
  const hasDigit = /\p{Nd}/u.test(password)
  const hasSpecial = /[^\p{Lu}\p{Ll}\p{Nd}\s]/u.test(password)
  return hasUpper && hasLower && hasDigit && hasSpecial
}

export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10)
}

export async function matchPassword(password: string, hash: string | null): Promise<boolean> {
  if (hash === null) {
    return false
  }
  return await bcrypt.compare(password, hash)
}
