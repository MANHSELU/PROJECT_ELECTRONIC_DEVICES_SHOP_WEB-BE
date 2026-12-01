export interface ExcelRowError {
  row: number
  message: string
}

export interface ExcelImportResult {
  created: number
  updated: number
}

export interface ReceiptImportLine {
  productId: number
  productName: string
  quantity: number
  unitCost: number
}

export type ExcelImportResponse = ExcelImportResult | ReceiptImportLine[]
