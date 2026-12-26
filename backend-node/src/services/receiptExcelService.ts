import type { Row as ExcelRow } from 'exceljs'
import { findAll } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { addRowError, addSheetWithHeader, createWorkbook, openWorksheet, parseInteger, parseNumber, readDataRows, readText, throwIfHasErrors } from '../utils/excel.ts'
import type { RowError } from '../utils/excel.ts'
import { MAX_LINES, MAX_MONEY, MAX_RECEIPT_QUANTITY } from '../utils/inputRules.ts'

const TITLES = ['Mã sản phẩm', 'Tên sản phẩm', 'Số lượng', 'Giá nhập']
const COL_PRODUCT_ID = 0
const COL_PRODUCT_NAME = 1
const COL_QUANTITY = 2
const COL_UNIT_COST = 3

async function findAllProducts(): Promise<Row[]> {
  return await findAll('SELECT product_id, product_name, sku FROM products ORDER BY product_id ASC')
}

export async function buildReceiptTemplate() {
  const products = await findAllProducts()
  const workbook = createWorkbook()
  const sheet = addSheetWithHeader(workbook, 'Dòng phiếu nhập', TITLES)
  if (products.length === 0) {
    sheet.addRow([null, 'Tên sản phẩm ví dụ', 10, 1000000])
  } else {
    sheet.addRow([products[0].product_id, products[0].product_name, 10, 1000000])
  }
  const productSheet = addSheetWithHeader(workbook, 'Danh sách sản phẩm', ['Mã sản phẩm', 'Tên sản phẩm', 'SKU'])
  for (const product of products) {
    productSheet.addRow([product.product_id, product.product_name, product.sku])
  }
  return workbook
}

function findProductById(idText: string, products: Row[], problems: string[]): Row | null {
  const productId = parseInteger(idText)
  const product = products.find((item) => item.product_id === productId)
  if (product === undefined) {
    problems.push('Không tìm thấy sản phẩm có mã ' + idText)
    return null
  }
  return product
}

function findProductByName(name: string, products: Row[], problems: string[]): Row | null {
  const matches = products.filter((item) => (item.product_name ?? '').trim().toLowerCase() === name.toLowerCase())
  if (matches.length === 0) {
    problems.push('Không tìm thấy sản phẩm tên "' + name + '"')
    return null
  }
  if (matches.length > 1) {
    problems.push('Có nhiều sản phẩm tên "' + name + '", hãy nhập Mã sản phẩm')
    return null
  }
  return matches[0]
}

function readProduct(row: ExcelRow, products: Row[], problems: string[]): Row | null {
  const idText = readText(row, COL_PRODUCT_ID)
  const name = readText(row, COL_PRODUCT_NAME)
  if (idText !== '') {
    return findProductById(idText, products, problems)
  }
  if (name !== '') {
    return findProductByName(name, products, problems)
  }
  problems.push('Phải nhập Mã sản phẩm hoặc Tên sản phẩm')
  return null
}

function readQuantity(row: ExcelRow, problems: string[]): number {
  const quantity = parseInteger(readText(row, COL_QUANTITY))
  if (quantity === null || quantity < 1 || quantity > MAX_RECEIPT_QUANTITY) {
    problems.push('Số lượng phải là số nguyên từ 1 đến 10000')
    return 0
  }
  return quantity
}

function readUnitCost(row: ExcelRow, problems: string[]): number | null {
  const text = readText(row, COL_UNIT_COST)
  if (text === '') {
    problems.push('Thiếu Giá nhập')
    return null
  }
  const unitCost = parseNumber(text)
  if (unitCost === null || unitCost < 0 || unitCost > MAX_MONEY || !Number.isInteger(unitCost)) {
    problems.push('Giá nhập phải là số nguyên từ 0 đến 1 tỷ')
    return null
  }
  return unitCost
}

export async function parseReceiptLines(file: Express.Multer.File | undefined) {
  const sheet = await openWorksheet(file)
  const rows = readDataRows(sheet, TITLES)
  const products = await findAllProducts()
  const errors: RowError[] = []
  const lines = []
  for (const row of rows) {
    const problems: string[] = []
    const product = readProduct(row, products, problems)
    lines.push({
      productId: product?.product_id ?? 0,
      productName: product?.product_name ?? null,
      quantity: readQuantity(row, problems),
      unitCost: readUnitCost(row, problems),
    })
    addRowError(errors, row, problems)
  }
  throwIfHasErrors(errors)
  if (lines.length > MAX_LINES) {
    throw new AppException('INPUT_INVALID', 'Một phiếu nhập tối đa ' + MAX_LINES + ' dòng')
  }
  return lines
}
