import { numberBody } from './params.ts'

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
