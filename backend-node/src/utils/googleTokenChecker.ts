import type { Row } from '../db.ts'

export function parseGoogleToken(json: string | null): Row | null {
  if (json === null || json.trim() === '') {
    return null
  }
  try {
    return JSON.parse(json)
  } catch (error) {
    return null
  }
}

function getText(data: Row | null, field: string): string | null {
  if (data === null || data[field] === undefined || data[field] === null) {
    return null
  }
  return String(data[field])
}

export function isAudienceValid(data: Row | null, clientId: string | null): boolean {
  if (data === null || clientId === null || clientId.trim() === '') {
    return false
  }
  return getText(data, 'aud') === clientId
}

export function isEmailVerified(data: Row | null): boolean {
  return getText(data, 'email_verified') === 'true'
}

export function getGoogleEmail(data: Row | null): string | null {
  return getText(data, 'email')
}

export function getGoogleName(data: Row | null): string | null {
  const name = getText(data, 'name')
  if (name !== null && name.trim() !== '') {
    return name
  }
  const email = getGoogleEmail(data)
  if (email === null) {
    return null
  }
  const at = email.indexOf('@')
  if (at > 0) {
    return email.substring(0, at)
  }
  return email
}
