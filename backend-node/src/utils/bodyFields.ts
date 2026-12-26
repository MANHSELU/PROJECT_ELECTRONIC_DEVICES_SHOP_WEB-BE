import { badParam } from './bodyValues.ts'
import { checkEnum } from './params.ts'

export function enumBody<T extends string>(value: unknown, name: string, values: readonly T[]): T | null {
  if (value === null || value === undefined) {
    return null
  }
  return checkEnum(value, name, values)
}

export function dateBody(value: unknown, name: string): string | null {
  if (value === null || value === undefined || value === '') {
    return null
  }
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T.*)?$/.test(value)) {
    throw badParam('Giá trị ' + name + ' không hợp lệ')
  }
  const text = value.substring(0, 10)
  const date = new Date(text + 'T00:00:00Z')
  if (Number.isNaN(date.getTime()) || date.toISOString().substring(0, 10) !== text) {
    throw badParam('Giá trị ' + name + ' không hợp lệ')
  }
  return text
}
