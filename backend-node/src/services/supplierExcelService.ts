import type { Row as ExcelRow } from 'exceljs'
import { execute, findAll, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { now } from '../utils/dates.ts'
import { addRowError, addSheetWithHeader, createWorkbook, openWorksheet, readDataRows, readOptionalText, readRequiredText, throwIfHasErrors } from '../utils/excel.ts'
import type { RowError } from '../utils/excel.ts'
import { isValidPhone } from '../utils/orderStatusRules.ts'

const TITLES = ['Tên', 'Số điện thoại', 'Zalo', 'Ghi chú']
const COL_NAME = 0
const COL_PHONE = 1
const COL_ZALO = 2
const COL_NOTE = 3

export function buildSupplierTemplate() {
  const workbook = createWorkbook()
  const sheet = addSheetWithHeader(workbook, 'Nhà cung cấp', TITLES)
  sheet.addRow(['Công ty linh kiện ví dụ', '0901234567', '0901234567', 'Giao hàng trong ngày'])
  return workbook
}

function readPhone(row: ExcelRow, problems: string[]): string | null {
  const phone = readOptionalText(row, COL_PHONE, 'Số điện thoại', 30, problems)
  if (phone === null) {
    return null
  }
  const digits = phone.replace(/\s/g, '')
  if (!isValidPhone(digits)) {
    problems.push('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0')
  }
  return digits
}

function parseAllRows(rows: ExcelRow[]): Row[] {
  const errors: RowError[] = []
  const items: Row[] = []
  const usedNames: string[] = []
  for (const row of rows) {
    const problems: string[] = []
    const item = {
      name: readRequiredText(row, COL_NAME, 'Tên', 200, problems),
      phone: readPhone(row, problems),
      zalo: readOptionalText(row, COL_ZALO, 'Zalo', 200, problems),
      note: readOptionalText(row, COL_NOTE, 'Ghi chú', 1000, problems),
    }
    if (item.name !== '') {
      const key = item.name.toLowerCase()
      if (usedNames.includes(key)) {
        problems.push('Tên ' + item.name + ' bị trùng với dòng khác trong file')
      }
      usedNames.push(key)
    }
    addRowError(errors, row, problems)
    items.push(item)
  }
  throwIfHasErrors(errors)
  return items
}

async function loadSuppliersByName(): Promise<Map<string, Row>> {
  const result = new Map<string, Row>()
  const suppliers = await findAll('SELECT * FROM supplier ORDER BY supplier_id ASC')
  for (const supplier of suppliers) {
    if (supplier.name !== null) {
      result.set(supplier.name.trim().toLowerCase(), supplier)
    }
  }
  return result
}

async function saveAll(items: Row[]) {
  const suppliersByName = await loadSuppliersByName()
  let created = 0
  let updated = 0
  for (const item of items) {
    const supplier = suppliersByName.get(item.name.toLowerCase())
    if (supplier === undefined) {
      await insert('supplier', { ...item, is_active: true, created_at: now() })
      created++
    } else {
      await execute('UPDATE supplier SET name = ?, phone = ?, zalo = ?, note = ? WHERE supplier_id = ?', [
        item.name,
        item.phone ?? supplier.phone,
        item.zalo ?? supplier.zalo,
        item.note ?? supplier.note,
        supplier.supplier_id,
      ])
      updated++
    }
  }
  return { created: created, updated: updated }
}

export async function importSuppliers(file: Express.Multer.File | undefined) {
  const sheet = await openWorksheet(file)
  const items = parseAllRows(readDataRows(sheet, TITLES))
  return await transaction(async () => await saveAll(items))
}
