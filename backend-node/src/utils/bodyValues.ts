import type { Request } from 'express'
import { numberBody, numberQuery } from './params.ts'

const MAX_INT = 2147483647

export function badValue(name: string): Error {
  return Object.assign(new Error('Giá trị ' + name + ' không hợp lệ'), { code: 'BAD_PARAM' })
}

export function textBody(value: unknown, name: string): string | null {
  if (value === null || value === undefined) {
    return null
  }
  if (typeof value === 'object') {
    throw badValue(name)
  }
  return String(value)
}

export function intBody(value: unknown, name: string): number | null {
  const number = numberBody(value, name)
  if (number === null) {
    return null
  }
  if (Math.abs(number) > MAX_INT) {
    throw badValue(name)
  }
  return Math.trunc(number)
}

export function booleanBody(value: unknown, name: string): boolean | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (value === true || value === 'true') {
    return true
  }
  if (value === false || value === 'false') {
    return false
  }
  throw badValue(name)
}

export function intListBody(value: unknown, name: string): (number | null)[] | null {
  if (value === null || value === undefined) {
    return null
  }
  if (!Array.isArray(value)) {
    throw badValue(name)
  }
  const result: (number | null)[] = []
  for (const item of value) {
    result.push(intBody(item, name))
  }
  return result
}

export function intQueryOrNull(req: Request, name: string): number | null {
  const value = numberQuery(req, name)
  if (value !== null && !Number.isInteger(value)) {
    throw badParam('Tham số ' + name + ' phải là số nguyên')
  }
  return value
}

export function badParam(message: string): Error {
  return Object.assign(new Error(message), { code: 'BAD_PARAM' })
}

function isRealDate(text: string): boolean {
  const date = new Date(text + 'T00:00:00Z')
  return !Number.isNaN(date.getTime()) && date.toISOString().substring(0, 10) === text
}

export function dateTimeBody(value: unknown, name: string): string | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  const text = String(value).replace(/Z$/, '')
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?$/.test(text) || !isRealDate(text.substring(0, 10)) || Number.isNaN(Date.parse(text))) {
    throw badParam('Giá trị ' + name + ' phải có dạng yyyy-MM-ddTHH:mm:ss')
  }
  return text.length === 16 ? text + ':00' : text
}

export function dateBody(value: unknown, name: string): string | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
    throw badValue(name)
  }
  if (!isRealDate(value)) {
    throw badValue(name)
  }
  return value
}
