import type { Response } from 'express'
import ExcelJS from 'exceljs'
import type { Cell, Row as ExcelRow, Workbook, Worksheet } from 'exceljs'
import { AppException } from '../errors/AppException.ts'
import type { ErrorName } from '../errors/errorCodes.ts'

const CONTENT_TYPE = 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
const MAX_FILE_SIZE = 5 * 1024 * 1024
const MAX_DATA_ROWS = 1000
const COLUMN_WIDTH = 24
const DAY_MS = 24 * 60 * 60 * 1000
const EXCEL_DAY_OF_1970 = 25569
const MAX_INT = 2147483647

export interface RowError {
  row: number
  message: string
}

export class ExcelImportException extends AppException {
  rows: RowError[]

  constructor(name: ErrorName, message?: string, rows: RowError[] = []) {
    super(name, message)
    this.rows = rows
  }
}

function invalidFile(message: string): ExcelImportException {
  return new ExcelImportException('EXCEL_FILE_INVALID', message)
}

export async function openWorksheet(file: Express.Multer.File | undefined): Promise<Worksheet> {
  if (file === undefined || file.size === 0) {
    throw invalidFile('Chưa chọn file Excel')
  }
  if (file.size > MAX_FILE_SIZE) {
    throw invalidFile('File Excel vượt quá 5MB')
  }
  if (!file.originalname.toLowerCase().endsWith('.xlsx')) {
    throw invalidFile('Chỉ nhận file Excel .xlsx')
  }
  const workbook = new ExcelJS.Workbook()
  try {
    await workbook.xlsx.load(file.buffer as any)
  } catch (error) {
    throw invalidFile('Không đọc được file Excel')
  }
  if (workbook.worksheets.length === 0) {
    throw invalidFile('Không đọc được file Excel')
  }
  return workbook.worksheets[0]
}

function numberToText(value: number): string {
  const text = String(value)
  if (!text.includes('e')) {
    return text
  }
  if (Number.isInteger(value)) {
    return BigInt(value).toString()
  }
  return value.toFixed(20).replace(/0+$/, '')
}

function valueToText(value: any): string {
  if (value === null || value === undefined) {
    return ''
  }
  if (typeof value === 'string') {
    return value.trim()
  }
  if (typeof value === 'number') {
    return numberToText(value)
  }
  if (typeof value === 'boolean') {
    return String(value)
  }
  if (value instanceof Date) {
    const days = value.getTime() / DAY_MS + EXCEL_DAY_OF_1970
    return numberToText(Number(days.toFixed(10)))
  }
  if (Array.isArray(value.richText)) {
    let text = ''
    for (const part of value.richText) {
      text += part.text
    }
    return text.trim()
  }
  if (value.hyperlink !== undefined) {
    return valueToText(value.text)
  }
  return ''
}

export function readText(row: ExcelRow, column: number): string {
  const cell: Cell = row.getCell(column + 1)
  if (cell.type === ExcelJS.ValueType.Merge) {
    return ''
  }
  if (cell.type === ExcelJS.ValueType.Formula) {
    return valueToText(cell.result)
  }
  return valueToText(cell.value)
}

function checkHeader(sheet: Worksheet, titles: string[]): void {
  const header = sheet.getRow(1)
  if (!header.hasValues) {
    throw invalidFile('File Excel thiếu dòng tiêu đề')
  }
  for (let i = 0; i < titles.length; i++) {
    if (readText(header, i).toLowerCase() !== titles[i].toLowerCase()) {
      throw invalidFile('Dòng tiêu đề không đúng file mẫu, cột ' + (i + 1) + ' phải là "' + titles[i] + '"')
    }
  }
}

function isBlankRow(row: ExcelRow, columnCount: number): boolean {
  for (let i = 0; i < columnCount; i++) {
    if (readText(row, i) !== '') {
      return false
    }
  }
  return true
}

export function readDataRows(sheet: Worksheet, titles: string[]): ExcelRow[] {
  checkHeader(sheet, titles)
  const rows: ExcelRow[] = []
  for (let i = 2; i <= sheet.rowCount; i++) {
    const row = sheet.findRow(i)
    if (row === undefined || isBlankRow(row, titles.length)) {
      continue
    }
    rows.push(row)
    if (rows.length > MAX_DATA_ROWS) {
      throw new ExcelImportException('EXCEL_TOO_MANY_ROWS')
    }
  }
  if (rows.length === 0) {
    throw invalidFile('File Excel không có dòng dữ liệu nào')
  }
  return rows
}

export function readRequiredText(row: ExcelRow, column: number, title: string, maxLength: number, problems: string[]): string {
  const text = readText(row, column)
  if (text === '') {
    problems.push('Thiếu ' + title)
  }
  if (text.length > maxLength) {
    problems.push(title + ' tối đa ' + maxLength + ' ký tự')
  }
  return text
}

export function readOptionalText(row: ExcelRow, column: number, title: string, maxLength: number, problems: string[]): string | null {
  const text = readText(row, column)
  if (text === '') {
    return null
  }
  if (text.length > maxLength) {
    problems.push(title + ' tối đa ' + maxLength + ' ký tự')
  }
  return text
}

export function parseNumber(text: string): number | null {
  const cleanText = text.replaceAll(' ', '')
  if (!/^[+-]?(\d+\.?\d*|\.\d+)(e[+-]?\d+)?$/i.test(cleanText)) {
    return null
  }
  return Number(cleanText)
}

export function parseInteger(text: string): number | null {
  const cleanText = text.replaceAll(' ', '')
  if (!/^[+-]?\d+$/.test(cleanText)) {
    return null
  }
  const value = Number(cleanText)
  return Math.abs(value) > MAX_INT ? null : value
}

export function addRowError(errors: RowError[], row: ExcelRow, problems: string[]): void {
  if (problems.length > 0) {
    errors.push({ row: row.number, message: problems.join('; ') })
  }
}

export function throwIfHasErrors(errors: RowError[]): void {
  if (errors.length > 0) {
    throw new ExcelImportException('EXCEL_ROWS_INVALID', undefined, errors)
  }
}

export function createWorkbook(): Workbook {
  return new ExcelJS.Workbook()
}

export function addSheetWithHeader(workbook: Workbook, sheetName: string, titles: string[]): Worksheet {
  const sheet = workbook.addWorksheet(sheetName)
  const header = sheet.addRow(titles)
  for (let i = 1; i <= titles.length; i++) {
    header.getCell(i).font = { name: 'Calibri', size: 11, bold: true }
    sheet.getColumn(i).width = COLUMN_WIDTH
  }
  return sheet
}

export async function sendWorkbook(res: Response, workbook: Workbook, fileName: string): Promise<void> {
  const content = await workbook.xlsx.writeBuffer()
  res.set('Content-Type', CONTENT_TYPE)
  res.set('Content-Disposition', 'attachment; filename="' + fileName + '"')
  res.send(Buffer.from(content))
}
