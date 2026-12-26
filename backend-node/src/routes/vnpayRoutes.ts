import { Router } from 'express'
import type { Request } from 'express'
import { buildReturnRedirect, handleIpn } from '../services/vnpayService.ts'
import { textQuery } from '../utils/params.ts'
import type { VnpayParams } from '../utils/vnpay.ts'

export const vnpayRoutes = Router()

function readParams(req: Request): VnpayParams {
  const params: VnpayParams = {}
  for (const name of Object.keys(req.query)) {
    params[name] = textQuery(req, name)
  }
  return params
}

vnpayRoutes.get('/api/payments/vnpay/return', async (req, res) => {
  res.status(302).set('Location', await buildReturnRedirect(readParams(req))).end()
})

vnpayRoutes.get('/api/payments/vnpay/ipn', async (req, res) => {
  res.json(await handleIpn(readParams(req)))
})
