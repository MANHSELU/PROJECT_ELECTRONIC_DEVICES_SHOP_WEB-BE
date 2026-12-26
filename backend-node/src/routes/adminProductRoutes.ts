import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { getFiles, readJsonPart, upload } from '../middleware/upload.ts'
import { adjustStock, createProduct, deleteImage, getAdminProduct, getAdminProducts, hideProduct, updateProduct } from '../services/adminProductService.ts'
import { buildProductTemplate, importProducts } from '../services/productExcelService.ts'
import { listMovements } from '../services/stockLedgerService.ts'
import { intQueryOrNull } from '../utils/bodyValues.ts'
import { sendWorkbook } from '../utils/excel.ts'
import { idParam, intQuery, textQuery } from '../utils/params.ts'

export const adminProductRoutes = Router()

adminProductRoutes.get('/api/admin/products/import-template', allow('ADMIN'), async (req, res) => {
  await sendWorkbook(res, await buildProductTemplate(), 'mau-nhap-san-pham.xlsx')
})

adminProductRoutes.post('/api/admin/products/import', allow('ADMIN'), upload.any(), async (req, res) => {
  res.json(await importProducts(getFiles(req, 'file')[0]))
})

adminProductRoutes.get('/api/admin/products', allow('ADMIN', 'SALE'), async (req, res) => {
  const categoryId = intQueryOrNull(req, 'categoryId')
  res.json(await getAdminProducts(intQuery(req, 'page', 0), intQuery(req, 'size', 12), textQuery(req, 'keyword'), categoryId))
})

adminProductRoutes.get('/api/admin/products/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getAdminProduct(idParam(req)))
})

adminProductRoutes.post('/api/admin/products', allow('ADMIN'), upload.any(), async (req, res) => {
  res.status(201).json(await createProduct(readJsonPart(req, 'data'), getFiles(req, 'images'), req.user.email))
})

adminProductRoutes.patch('/api/admin/products/:id', allow('ADMIN', 'SALE'), upload.any(), async (req, res) => {
  const isAdmin = req.user.role === 'ADMIN'
  res.json(await updateProduct(idParam(req), readJsonPart(req, 'data'), getFiles(req, 'images'), isAdmin))
})

adminProductRoutes.delete('/api/admin/products/:id', allow('ADMIN'), async (req, res) => {
  await hideProduct(idParam(req))
  res.json({ message: 'Đã ẩn sản phẩm' })
})

adminProductRoutes.delete('/api/admin/products/:id/images/:imageId', allow('ADMIN', 'SALE'), async (req, res) => {
  await deleteImage(idParam(req), idParam(req, 'imageId'))
  res.json({ message: 'Đã xóa ảnh' })
})

adminProductRoutes.post('/api/admin/products/:id/stock-adjust', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  res.json(await adjustStock(idParam(req), req.body, req.user.email))
})

adminProductRoutes.get('/api/admin/products/:id/stock-movements', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await listMovements(idParam(req), intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})
