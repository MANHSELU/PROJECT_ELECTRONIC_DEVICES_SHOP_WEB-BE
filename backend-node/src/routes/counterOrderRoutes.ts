import { Router } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { createCounterOrder, PAYMENT_METHODS, updateCounterOrder } from '../services/counterOrderService.ts'
import { RECEIPT_METHODS } from '../services/paymentReceiptService.ts'
import { enumBody } from '../utils/bodyFields.ts'
import { booleanBody, intBody, textBody } from '../utils/bodyValues.ts'
import { idParam, numberBody } from '../utils/params.ts'

export const counterOrderRoutes = Router()

counterOrderRoutes.post('/api/admin/orders', allow('SALE'), requireBody, async (req, res) => {
  const body = req.body
  const request = {
    quoteId: intBody(body.quoteId, 'quoteId'),
    shippingFee: numberBody(body.shippingFee, 'shippingFee'),
    depositAmount: numberBody(body.depositAmount, 'depositAmount'),
    needsAssembly: booleanBody(body.needsAssembly, 'needsAssembly') ?? false,
    paymentMethod: enumBody(body.paymentMethod, 'paymentMethod', PAYMENT_METHODS),
    pickupAtStore: booleanBody(body.pickupAtStore, 'pickupAtStore') ?? false,
    shippingAddress: textBody(body.shippingAddress, 'shippingAddress'),
    note: textBody(body.note, 'note'),
    depositMethod: enumBody(body.depositMethod, 'depositMethod', RECEIPT_METHODS),
  }
  res.status(201).json(await createCounterOrder(request, req.user))
})

counterOrderRoutes.patch('/api/admin/orders/:id', allow('SALE'), requireBody, async (req, res) => {
  const body = req.body
  const request = {
    depositAmount: numberBody(body.depositAmount, 'depositAmount'),
    needsAssembly: booleanBody(body.needsAssembly, 'needsAssembly'),
    note: textBody(body.note, 'note'),
    shippingAddress: textBody(body.shippingAddress, 'shippingAddress'),
    paymentMethod: enumBody(body.paymentMethod, 'paymentMethod', PAYMENT_METHODS),
    pickupAtStore: booleanBody(body.pickupAtStore, 'pickupAtStore'),
  }
  res.json(await updateCounterOrder(idParam(req), request, req.user))
})
