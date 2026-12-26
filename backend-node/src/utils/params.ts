import type { Request } from 'express'

class BadParam extends Error {
  code = 'BAD_PARAM'
}

export function idParam(req: Request, name = 'id'): number {
  const text = String(req.params[name])
  if (!/^-?\d{1,10}$/.test(text)) {
    throw new BadParam('Tham số ' + name + ' không hợp lệ')
  }
  return Number(text)
}

export function textQuery(req: Request, name: string): string | null {
  const value = req.query[name]
  if (Array.isArray(value)) {
    return String(value[0])
  }
  if (value === undefined) {
    return null
  }
  return String(value)
}

export function numberQuery(req: Request, name: string): number | null {
  const text = textQuery(req, name)
  if (text === null || text === '') {
    return null
  }
  const value = Number(text)
  if (Number.isNaN(value)) {
    throw new BadParam('Tham số ' + name + ' phải là số')
  }
  return value
}

export function intQuery(req: Request, name: string, defaultValue: number): number {
  const value = numberQuery(req, name)
  if (value === null) {
    return defaultValue
  }
  if (!Number.isInteger(value)) {
    throw new BadParam('Tham số ' + name + ' phải là số nguyên')
  }
  return value
}

export function booleanQuery(req: Request, name: string): boolean | null {
  const text = textQuery(req, name)
  if (text === null || text === '') {
    return null
  }
  const value = text.trim().toLowerCase()
  if (['true', '1', 'yes', 'on'].includes(value)) {
    return true
  }
  if (['false', '0', 'no', 'off'].includes(value)) {
    return false
  }
  throw new BadParam('Tham số ' + name + ' phải là true hoặc false')
}

export function enumQuery<T extends string>(req: Request, name: string, values: readonly T[]): T | null {
  const text = textQuery(req, name)
  if (text === null || text === '') {
    return null
  }
  return checkEnum(text, name, values)
}

export function checkEnum<T extends string>(value: unknown, name: string, values: readonly T[]): T {
  if (!values.includes(value as T)) {
    throw new BadParam('Giá trị ' + name + ' không hợp lệ')
  }
  return value as T
}

export function isRealDate(text: string): boolean {
  const date = new Date(text + 'T00:00:00Z')
  return !Number.isNaN(date.getTime()) && date.toISOString().substring(0, 10) === text
}

export function dateQuery(req: Request, name: string): string | null {
  const text = textQuery(req, name)
  if (text === null || text === '') {
    return null
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text) || !isRealDate(text)) {
    throw new BadParam('Tham số ' + name + ' phải có dạng yyyy-MM-dd')
  }
  return text
}

export function numberBody(value: unknown, name: string): number | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const number = typeof value === 'number' ? value : Number(value)
  if (typeof value === 'boolean' || typeof value === 'object' || Number.isNaN(number)) {
    throw new BadParam('Giá trị ' + name + ' phải là số')
  }
  return number
}
