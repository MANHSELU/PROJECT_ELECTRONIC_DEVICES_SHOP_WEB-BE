import { Router } from 'express'
import type { Request } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { cancelMyOrder, createOrder, getMyOrder, getMyOrders, getPaymentInfo } from '../services/orderService.ts'
import type { CreateOrderRequest } from '../services/orderService.ts'
import { createVnpayUrl } from '../services/vnpayService.ts'
import { intBody, textBody } from '../utils/bodyValues.ts'
import { checkEnum, idParam, intQuery } from '../utils/params.ts'

export const orderRoutes = Router()

const PAYMENT_METHODS = ['COD', 'BANK_TRANSFER', 'VNPAY', 'CASH'] as const

function readCreateOrder(body: any): CreateOrderRequest {
  return {
    receiverName: textBody(body.receiverName, 'receiverName'),
    receiverPhone: textBody(body.receiverPhone, 'receiverPhone'),
    shippingAddress: textBody(body.shippingAddress, 'shippingAddress'),
    paymentMethod: (body.paymentMethod ?? null) === null ? null : checkEnum(body.paymentMethod, 'paymentMethod', PAYMENT_METHODS),
    voucherCode: textBody(body.voucherCode, 'voucherCode'),
    addressId: intBody(body.addressId, 'addressId'),
  }
}

function getClientIp(req: Request): string {
  const forwarded = req.header('X-Forwarded-For')
  let ip = req.socket.remoteAddress ?? ''
  if (forwarded !== undefined && forwarded !== '') {
    ip = forwarded.split(',')[0].trim()
  }
  if (ip === '::1' || ip === '0:0:0:0:0:0:0:1') {
    return '127.0.0.1'
  }
  return ip.replace(/^::ffff:/, '')
}

orderRoutes.post('/api/orders', allow('MEMBER'), requireBody, async (req, res) => {
  res.status(201).json(await createOrder(req.user.email, readCreateOrder(req.body)))
})

orderRoutes.get('/api/orders', allow('MEMBER'), async (req, res) => {
  res.json(await getMyOrders(req.user.email, intQuery(req, 'page', 0), intQuery(req, 'size', 10)))
})

orderRoutes.get('/api/orders/:id', allow('MEMBER'), async (req, res) => {
  res.json(await getMyOrder(req.user.email, idParam(req)))
})

orderRoutes.patch('/api/orders/:id/cancel', allow('MEMBER'), async (req, res) => {
  res.json(await cancelMyOrder(req.user.email, idParam(req)))
})

orderRoutes.get('/api/orders/:id/payment-info', allow('MEMBER'), async (req, res) => {
  res.json(await getPaymentInfo(req.user.email, idParam(req)))
})

orderRoutes.post('/api/orders/:id/vnpay-url', allow('MEMBER'), async (req, res) => {
  res.json(await createVnpayUrl(req.user.user_id, idParam(req), getClientIp(req)))
})
