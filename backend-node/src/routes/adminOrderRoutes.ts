import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { getOrder, searchOrders, updatePayment, updateStatus } from '../services/adminOrderService.ts'
import { textBody } from '../utils/bodyValues.ts'
import { booleanQuery, checkEnum, dateQuery, enumQuery, idParam, intQuery, textQuery } from '../utils/params.ts'

export const adminOrderRoutes = Router()

const ORDER_STATUSES = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED'] as const
const PAYMENT_STATUSES = ['UNPAID', 'PAID', 'FAILED', 'REFUNDED'] as const
const RECEIPT_METHODS = ['CASH', 'BANK_TRANSFER'] as const

function readEnum<T extends string>(value: unknown, name: string, values: readonly T[]): T | null {
  if (value === null || value === undefined) {
    return null
  }
  return checkEnum(value, name, values)
}

adminOrderRoutes.get('/api/admin/orders', allow('ADMIN', 'SALE'), async (req, res) => {
  const filter = {
    status: enumQuery(req, 'status', ORDER_STATUSES),
    keyword: textQuery(req, 'keyword'),
    fromDate: dateQuery(req, 'fromDate'),
    toDate: dateQuery(req, 'toDate'),
    needRefund: booleanQuery(req, 'needRefund') ?? false,
    source: enumQuery(req, 'source', ['WEB', 'STAFF']),
  }
  res.json(await searchOrders(filter, intQuery(req, 'page', 0), intQuery(req, 'size', 10)))
})

adminOrderRoutes.get('/api/admin/orders/:id', allow('ADMIN', 'SALE'), async (req, res) => {
  res.json(await getOrder(idParam(req)))
})

adminOrderRoutes.patch('/api/admin/orders/:id/status', allow('ADMIN', 'SALE'), requireBody, async (req, res) => {
  const request = {
    status: readEnum(req.body.status, 'status', ORDER_STATUSES),
    trackingCode: textBody(req.body.trackingCode, 'trackingCode'),
    shippingUnit: textBody(req.body.shippingUnit, 'shippingUnit'),
    note: textBody(req.body.note, 'note'),
  }
  res.json(await updateStatus(idParam(req), request, req.user))
})

adminOrderRoutes.patch('/api/admin/orders/:id/payment', allow('SALE'), requireBody, async (req, res) => {
  const request = {
    paymentStatus: readEnum(req.body.paymentStatus, 'paymentStatus', PAYMENT_STATUSES),
    method: readEnum(req.body.method, 'method', RECEIPT_METHODS),
    note: textBody(req.body.note, 'note'),
  }
  res.json(await updatePayment(idParam(req), request, req.user.email))
})
