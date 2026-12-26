import { Router } from 'express'
import type { Request } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { getAdminSettings, getPublicSettings, updateSettings } from '../services/settingsService.ts'
import type { BankRequest } from '../services/settingsService.ts'
import { badValue, intBody, textBody } from '../utils/accountBody.ts'
import { numberBody } from '../utils/params.ts'

export const settingsRoutes = Router()

function readBank(req: Request): BankRequest | null {
  const bank = req.body.bank
  if (bank === null || bank === undefined) {
    return null
  }
  if (typeof bank !== 'object' || Array.isArray(bank)) {
    throw badValue('bank')
  }
  return {
    name: textBody(bank.name, 'name'),
    account: textBody(bank.account, 'account'),
    owner: textBody(bank.owner, 'owner'),
  }
}

settingsRoutes.get('/api/settings/public', async (req, res) => {
  res.json(await getPublicSettings())
})

settingsRoutes.get('/api/admin/settings', allow('ADMIN'), async (req, res) => {
  res.json(await getAdminSettings())
})

settingsRoutes.patch('/api/admin/settings', allow('ADMIN'), requireBody, async (req, res) => {
  const request = {
    shippingFee: numberBody(req.body.shippingFee, 'shippingFee'),
    freeShipThreshold: numberBody(req.body.freeShipThreshold, 'freeShipThreshold'),
    lowStockThreshold: intBody(req.body.lowStockThreshold, 'lowStockThreshold'),
    bank: readBank(req),
  }
  res.json(await updateSettings(request))
})
