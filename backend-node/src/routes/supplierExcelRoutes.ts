import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { getFiles, upload } from '../middleware/upload.ts'
import { buildReceiptTemplate, parseReceiptLines } from '../services/receiptExcelService.ts'
import { buildSupplierTemplate, importSuppliers } from '../services/supplierExcelService.ts'
import { sendWorkbook } from '../utils/excel.ts'

export const supplierExcelRoutes = Router()

supplierExcelRoutes.get('/api/admin/suppliers/import-template', allow('ADMIN', 'SALE'), async (req, res) => {
  await sendWorkbook(res, buildSupplierTemplate(), 'mau-nhap-nha-cung-cap.xlsx')
})

supplierExcelRoutes.post('/api/admin/suppliers/import', allow('ADMIN', 'SALE'), upload.any(), async (req, res) => {
  res.json(await importSuppliers(getFiles(req, 'file')[0]))
})

supplierExcelRoutes.get('/api/admin/stock-receipts/import-template', allow('ADMIN', 'SALE'), async (req, res) => {
  await sendWorkbook(res, await buildReceiptTemplate(), 'mau-nhap-dong-phieu-nhap.xlsx')
})

supplierExcelRoutes.post('/api/admin/stock-receipts/import-lines', allow('ADMIN', 'SALE'), upload.any(), async (req, res) => {
  res.json(await parseReceiptLines(getFiles(req, 'file')[0]))
})
