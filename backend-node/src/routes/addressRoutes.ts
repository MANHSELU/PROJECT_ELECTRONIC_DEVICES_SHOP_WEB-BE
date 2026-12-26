import { Router } from 'express'
import type { Request } from 'express'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { createAddress, deleteAddress, getMyAddresses, setDefaultAddress, updateAddress } from '../services/addressService.ts'
import type { AddressRequest } from '../services/addressService.ts'
import { booleanBody, textBody } from '../utils/accountBody.ts'
import { idParam } from '../utils/params.ts'

export const addressRoutes = Router()

function readAddress(req: Request): AddressRequest {
  return {
    receiverName: textBody(req.body.receiverName, 'receiverName'),
    phone: textBody(req.body.phone, 'phone'),
    addressLine: textBody(req.body.addressLine, 'addressLine'),
    isDefault: booleanBody(req.body.isDefault, 'isDefault'),
  }
}

addressRoutes.get('/api/addresses', allow('MEMBER'), async (req, res) => {
  res.json(await getMyAddresses(req.user.user_id))
})

addressRoutes.post('/api/addresses', allow('MEMBER'), requireBody, async (req, res) => {
  res.status(201).json(await createAddress(req.user.user_id, readAddress(req)))
})

addressRoutes.patch('/api/addresses/:id', allow('MEMBER'), requireBody, async (req, res) => {
  res.json(await updateAddress(req.user.user_id, idParam(req), readAddress(req)))
})

addressRoutes.delete('/api/addresses/:id', allow('MEMBER'), async (req, res) => {
  await deleteAddress(req.user.user_id, idParam(req))
  res.status(204).end()
})

addressRoutes.patch('/api/addresses/:id/default', allow('MEMBER'), async (req, res) => {
  res.json(await setDefaultAddress(req.user.user_id, idParam(req)))
})
