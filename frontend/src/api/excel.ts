import type { ExcelImportResponse, ExcelRowError } from '../types/excel'

export class ExcelImportError extends Error {
  status: number
  rows: ExcelRowError[]

  constructor(message: string, status: number, rows: ExcelRowError[]) {
    super(message)
    this.status = status
    this.rows = rows
  }
}

export async function downloadExcelTemplate(url: string, fileName: string): Promise<void> {
  const response = await fetch(url, { method: 'GET', credentials: 'include' })
  if (!response.ok) {
    throw new Error('Không tải được file mẫu (mã ' + response.status + ')')
  }
  const blob = await response.blob()
  const objectUrl = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = objectUrl
  link.download = fileName
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  URL.revokeObjectURL(objectUrl)
}

function readImportError(text: string, status: number): ExcelImportError {
  let message = 'Nhập file thất bại (mã ' + status + ')'
  let rows: ExcelRowError[] = []
  try {
    const data = JSON.parse(text)
    if (data.message) {
      message = data.message
    }
    if (Array.isArray(data.rows)) {
      rows = data.rows
    }
  } catch (error) {
    if (text !== '') {
      message = text
    }
  }
  if (status === 403) {
    message = 'Bạn không có quyền nhập dữ liệu này'
  }
  return new ExcelImportError(message, status, rows)
}

export async function uploadExcelFile(url: string, file: File): Promise<ExcelImportResponse> {
  const form = new FormData()
  form.append('file', file)
  const response = await fetch(url, { method: 'POST', credentials: 'include', body: form })
  const text = await response.text()
  if (!response.ok) {
    throw readImportError(text, response.status)
  }
  return JSON.parse(text) as ExcelImportResponse
}
