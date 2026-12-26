import { Router } from 'express'
import { AppException } from '../errors/AppException.ts'
import { allow } from '../middleware/auth.ts'
import { requireBody } from '../middleware/body.ts'
import { changePassword } from '../services/authService.ts'
import { toProfileDTO, updateProfile } from '../services/profileService.ts'
import { textBody } from '../utils/accountBody.ts'

export const profileRoutes = Router()

const allowAll = allow('MEMBER', 'ADMIN', 'SALE', 'TECHNICIAN')

profileRoutes.get('/api/profile', allowAll, (req, res) => {
  res.json(toProfileDTO(req.user))
})

profileRoutes.patch('/api/updateProfile', allowAll, requireBody, async (req, res) => {
  const request = {
    userName: textBody(req.body.userName, 'userName'),
    phone: textBody(req.body.phone, 'phone'),
    address: textBody(req.body.address, 'address'),
  }
  try {
    await updateProfile(req.user.user_id, request)
    res.json({ message: 'Profile Updated Successfully' })
  } catch (error: any) {
    res.status(400).json({ message: error.message })
  }
})

profileRoutes.patch('/api/changePass', allowAll, requireBody, async (req, res) => {
  const request = {
    oldPassword: textBody(req.body.oldPassword, 'oldPassword'),
    newPassword: textBody(req.body.newPassword, 'newPassword'),
    newPasswordConfirm: textBody(req.body.newPasswordConfirm, 'newPasswordConfirm'),
  }
  try {
    await changePassword(req.user, request)
    res.status(204).end()
  } catch (error) {
    if (error instanceof AppException) {
      res.status(404).json({ message: error.message })
      return
    }
    throw error
  }
})
