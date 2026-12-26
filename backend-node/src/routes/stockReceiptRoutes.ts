import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import {
  cancelReceipt,
  completeReceipt,
  createReceipt,
  getReceipt,
  getReceipts,
  STOCK_RECEIPT_STATUSES,
  updateReceipt,
} from '../services/stockReceiptService.ts'
import type { StockReceiptLineRequest, StockReceiptRequest } from '../services/stockReceiptService.ts'
import { dateBody } from '../utils/bodyFields.ts'
import { badParam, intBody, intQueryOrNull, textBody } from '../utils/bodyValues.ts'
import { dateQuery, enumQuery, idParam, intQuery, numberBody } from '../utils/params.ts'

export const stockReceiptRoutes = Router()

function readLine(line: any): StockReceiptLineRequest | null {
  if (line === null) {
    return null
  }
  if (typeof line !== 'object') {
    throw badParam('Dòng phiếu nhập không hợp lệ')
  }
  return {
    productId: intBody(line.productId, 'productId'),
    newProductName: textBody(line.newProductName, 'newProductName'),
    newProductSku: textBody(line.newProductSku, 'newProductSku'),
    newProductCategoryId: intBody(line.newProductCategoryId, 'newProductCategoryId'),
    plannedSalePrice: numberBody(line.plannedSalePrice, 'plannedSalePrice'),
    quantity: intBody(line.quantity, 'quantity') ?? 0,
    purchasePrice: numberBody(line.purchasePrice, 'purchasePrice'),
  }
}

function readRequest(body: any): StockReceiptRequest {
  let lines: (StockReceiptLineRequest | null)[] | null = null
  if (body.lines !== null && body.lines !== undefined) {
    if (!Array.isArray(body.lines)) {
      throw badParam('Giá trị lines phải là danh sách')
    }
    lines = body.lines.map(readLine)
  }
  return {
    supplierId: intBody(body.supplierId, 'supplierId'),
    receivedDate: dateBody(body.receivedDate, 'receivedDate'),
    note: textBody(body.note, 'note'),
    lines: lines,
  }
}

stockReceiptRoutes.get('/api/admin/stock-receipts', allow('ADMIN', 'SALE'), async (req, res) => {
  const status = enumQuery(req, 'status', STOCK_RECEIPT_STATUSES)
  const supplierId = intQueryOrNull(req, 'supplierId')
  const fromDate = dateQuery(req, 'fromDate')
  const toDate = dateQuery(req, 'toDate')
  res.json(await getReceipts(status, supplierId, fromDate, toDate, intQuery(req, 'page', 0), intQuery(req, 'size', 20)))
})

stockReceiptRoutes.get('/api/admin/stock-receipts/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getReceipt(idParam(req)))
})

stockReceiptRoutes.post('/api/admin/stock-receipts', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  res.status(201).json(await createReceipt(readRequest(req.body), req.user))
})

stockReceiptRoutes.patch('/api/admin/stock-receipts/:id', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  res.json(await updateReceipt(idParam(req), readRequest(req.body)))
})

stockReceiptRoutes.post('/api/admin/stock-receipts/:id/complete', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await completeReceipt(idParam(req), req.user))
})

stockReceiptRoutes.post('/api/admin/stock-receipts/:id/cancel', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await cancelReceipt(idParam(req), req.user))
})
