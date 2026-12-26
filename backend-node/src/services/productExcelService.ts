import type { Row as ExcelRow } from 'exceljs'
import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { now } from '../utils/dates.ts'
import {
  addRowError,
  addSheetWithHeader,
  createWorkbook,
  openWorksheet,
  parseInteger,
  parseNumber,
  readDataRows,
  readOptionalText,
  readRequiredText,
  readText,
  throwIfHasErrors,
} from '../utils/excel.ts'
import type { RowError } from '../utils/excel.ts'
import { MAX_MONEY, MAX_SALE_QUANTITY } from '../utils/inputRules.ts'

const TITLES = ['Tên sản phẩm', 'SKU', 'Danh mục', 'Hãng sản xuất', 'Mã nhà sản xuất', 'Giá bán', 'Số lượng đặt tối thiểu', 'Mô tả', 'Đang bán']
const WARRANTY_TITLE = 'Bảo hành (tháng)'
const COL_NAME = 0
const COL_SKU = 1
const COL_CATEGORY = 2
const COL_MANUFACTURER = 3
const COL_PART_NUMBER = 4
const COL_PRICE = 5
const COL_MIN_ORDER = 6
const COL_DESCRIPTION = 7
const COL_ACTIVE = 8
const COL_WARRANTY = 9

export async function buildProductTemplate() {
  const categories = await findAll('SELECT category_name FROM category ORDER BY sort_order ASC, category_name ASC')
  const workbook = createWorkbook()
  const sheet = addSheetWithHeader(workbook, 'Sản phẩm', [...TITLES, WARRANTY_TITLE])
  const categoryName = categories.length > 0 ? categories[0].category_name : 'Bàn phím'
  sheet.addRow(['Bàn phím cơ ví dụ K1', 'VIDU-K1', categoryName, 'Logitech', '920-000001', 1500000, 1, 'Mô tả ngắn của sản phẩm', 'Có', 12])
  const categorySheet = addSheetWithHeader(workbook, 'Danh mục', ['Tên danh mục'])
  for (const category of categories) {
    categorySheet.addRow([category.category_name])
  }
  return workbook
}

function readCategoryId(row: ExcelRow, categories: Row[], problems: string[]): number | null {
  const categoryName = readText(row, COL_CATEGORY)
  if (categoryName === '') {
    problems.push('Thiếu Danh mục')
    return null
  }
  for (const category of categories) {
    if ((category.category_name ?? '').trim().toLowerCase() === categoryName.toLowerCase()) {
      return category.category_id
    }
  }
  problems.push('Không tìm thấy danh mục "' + categoryName + '"')
  return null
}

function readPrice(row: ExcelRow, problems: string[]): number | null {
  const text = readText(row, COL_PRICE)
  if (text === '') {
    problems.push('Thiếu Giá bán')
    return null
  }
  const price = parseNumber(text)
  if (price === null || price <= 0 || price > MAX_MONEY || !Number.isInteger(price)) {
    problems.push('Giá bán phải là số nguyên từ 1 đến 1 tỷ')
    return null
  }
  return price
}

function readMinOrderQty(row: ExcelRow, problems: string[]): number | null {
  const text = readText(row, COL_MIN_ORDER)
  if (text === '') {
    return null
  }
  const quantity = parseInteger(text)
  if (quantity === null || quantity < 1 || quantity > MAX_SALE_QUANTITY) {
    problems.push('Số lượng đặt tối thiểu phải là số nguyên từ 1 đến 999')
    return null
  }
  return quantity
}

function readWarrantyMonths(row: ExcelRow, problems: string[]): number | null {
  const text = readText(row, COL_WARRANTY)
  if (text === '') {
    return null
  }
  const months = parseInteger(text)
  if (months === null || months < 0 || months > 120) {
    problems.push('Bảo hành (tháng) phải là số nguyên từ 0 đến 120')
    return null
  }
  return months
}

function readActive(row: ExcelRow, problems: string[]): boolean | null {
  const text = readText(row, COL_ACTIVE).toLowerCase()
  if (text === '') {
    return null
  }
  if (['có', 'co', 'true', '1'].includes(text)) {
    return true
  }
  if (['không', 'khong', 'false', '0'].includes(text)) {
    return false
  }
  problems.push('Cột Đang bán chỉ nhận Có hoặc Không')
  return null
}

function parseRow(row: ExcelRow, categories: Row[], problems: string[]): Row {
  return {
    product_name: readRequiredText(row, COL_NAME, 'Tên sản phẩm', 255, problems),
    sku: readRequiredText(row, COL_SKU, 'SKU', 64, problems),
    manufacturer: readOptionalText(row, COL_MANUFACTURER, 'Hãng sản xuất', 100, problems),
    part_number: readOptionalText(row, COL_PART_NUMBER, 'Mã nhà sản xuất', 100, problems),
    description: readOptionalText(row, COL_DESCRIPTION, 'Mô tả', 255, problems),
    category_id: readCategoryId(row, categories, problems),
    product_price: readPrice(row, problems),
    min_order_qty: readMinOrderQty(row, problems),
    is_active: readActive(row, problems),
    warranty_months: null,
  }
}

async function checkPriceAgainstTiers(item: Row, problems: string[]): Promise<void> {
  const tier = await findOne('SELECT t.id FROM price_tier t JOIN products p ON p.product_id = t.product_id WHERE p.sku = ? AND t.unit_price >= ? LIMIT 1', [
    item.sku,
    item.product_price,
  ])
  if (tier !== null) {
    problems.push('Giá bán mới phải lớn hơn giá theo số lượng đang có của sản phẩm')
  }
}

async function parseAllRows(rows: ExcelRow[], hasWarrantyColumn: boolean): Promise<Row[]> {
  const categories = await findAll('SELECT category_id, category_name FROM category ORDER BY category_id ASC')
  const errors: RowError[] = []
  const items: Row[] = []
  const usedSkus: string[] = []
  for (const row of rows) {
    const problems: string[] = []
    const item = parseRow(row, categories, problems)
    if (hasWarrantyColumn) {
      item.warranty_months = readWarrantyMonths(row, problems)
    }
    if (item.sku !== '') {
      const key = item.sku.toLowerCase()
      if (usedSkus.includes(key)) {
        problems.push('SKU ' + item.sku + ' bị trùng với dòng khác trong file')
      }
      usedSkus.push(key)
    }
    if (problems.length === 0) {
      await checkPriceAgainstTiers(item, problems)
    }
    addRowError(errors, row, problems)
    items.push(item)
  }
  throwIfHasErrors(errors)
  return items
}

function getSentColumns(item: Row): Row {
  const columns: Row = {}
  for (const name of Object.keys(item)) {
    if (item[name] !== null) {
      columns[name] = item[name]
    }
  }
  return columns
}

async function saveAll(items: Row[]) {
  let created = 0
  let updated = 0
  for (const item of items) {
    const columns = getSentColumns(item)
    const product = await findOne('SELECT product_id FROM products WHERE sku = ?', [item.sku])
    if (product === null) {
      await insert('products', { quantity: 0, is_active: true, min_order_qty: 1, sold_count: 0, created_at: now(), ...columns })
      created++
    } else {
      await execute('UPDATE products SET ? WHERE product_id = ?', [columns, product.product_id])
      updated++
    }
  }
  return { created: created, updated: updated }
}

export async function importProducts(file: Express.Multer.File | undefined) {
  const sheet = await openWorksheet(file)
  const rows = readDataRows(sheet, TITLES)
  const hasWarrantyColumn = readText(sheet.getRow(1), COL_WARRANTY).toLowerCase() === WARRANTY_TITLE.toLowerCase()
  const items = await parseAllRows(rows, hasWarrantyColumn)
  return await transaction(async () => await saveAll(items))
}
