import { Router } from 'express'
import type { Response } from 'express'
import { config } from '../config.ts'
import { AppException } from '../errors/AppException.ts'
import { requireBody } from '../middleware/body.ts'
import { login, register, resetPassword, sendOtp, verifyUser } from '../services/authService.ts'
import { getGoogleClientId, loginWithGoogle } from '../services/googleLoginService.ts'
import { badValue, textBody } from '../utils/accountBody.ts'
import { isBlank } from '../utils/inputRules.ts'
import { textQuery } from '../utils/params.ts'

const EMAIL_PATTERN =
  /^[a-z0-9!#$%&'*+/=?^_`{|}~\u0080-\uffff-]+(\.[a-z0-9!#$%&'*+/=?^_`{|}~\u0080-\uffff-]+)*@[a-z0-9\u0080-\uffff-]+(\.[a-z0-9\u0080-\uffff-]+)*$/i

export const authRoutes = Router()

function setTokenCookie(res: Response, token: string): void {
  res.setHeader('Set-Cookie', 'token=' + token + '; Path=/; HttpOnly; Max-Age=3600; SameSite=Lax')
}

function checkLogin(email: string | null, password: string | null): string | null {
  if (isBlank(email)) {
    return 'Email is required'
  }
  if (isBlank(password)) {
    return 'Password is required'
  }
  return null
}

function checkRegister(username: string, email: string, password: string, confirmPassword: string): string | null {
  if (isBlank(username)) {
    return 'Full Name is required'
  }
  if (isBlank(email)) {
    return 'Email is required'
  }
  if (!EMAIL_PATTERN.test(email)) {
    return 'Email is not in the correct format'
  }
  if (isBlank(password)) {
    return 'Password is required'
  }
  if (password.length < 8 || password.length > 20) {
    return 'Password must be between 8-20 characters'
  }
  if (isBlank(confirmPassword)) {
    return 'Confirm Password is required'
  }
  return null
}

authRoutes.post('/api/login', requireBody, async (req, res) => {
  const email = textBody(req.body.email, 'email')
  const password = textBody(req.body.password, 'password')
  const problem = checkLogin(email, password)
  if (problem !== null) {
    res.status(400).json({ message: problem })
    return
  }
  try {
    const token = await login(email ?? '', password ?? '')
    setTokenCookie(res, token)
    res.json({ message: 'Login successfully' })
  } catch (error: any) {
    if (error instanceof AppException) {
      res.status(error.status).json({ message: error.message })
      return
    }
    res.status(400).json({ message: error.message })
  }
})

authRoutes.post('/api/logout', (req, res) => {
  res.setHeader('Set-Cookie', 'token=; Path=/; HttpOnly; Max-Age=0; SameSite=Lax')
  res.json({ message: 'Logout successfully' })
})

authRoutes.post('/api/register', requireBody, async (req, res) => {
  const username = textBody(req.body.username, 'username') ?? ''
  const email = textBody(req.body.email, 'email') ?? ''
  const password = textBody(req.body.password, 'password') ?? ''
  const confirmPassword = textBody(req.body.confirmPassword, 'confirmPassword') ?? ''
  const problem = checkRegister(username, email, password, confirmPassword)
  if (problem !== null) {
    res.status(400).json({ message: problem })
    return
  }
  try {
    await register({ username: username, email: email, password: password, confirmPassword: confirmPassword })
    res.status(201).json({ message: 'Register Success. Please check your mail to get verify link' })
  } catch (error: any) {
    console.error(error.message)
    res.status(400).json({ message: error.message })
  }
})

authRoutes.get('/api/verify', async (req, res) => {
  const token = textQuery(req, 'token')
  if (token === null) {
    throw badValue('token')
  }
  try {
    await verifyUser(token)
    res.status(302).set('Location', config.frontendUrl + '/common/login?verified=true').end()
  } catch (error: any) {
    res.status(400).json({ message: error.message })
  }
})

authRoutes.post('/api/sendOTP', requireBody, async (req, res) => {
  await sendOtp(textBody(req.body.email, 'email'))
  res.json({ message: 'Send OTP Success' })
})

authRoutes.patch('/api/resetPass', requireBody, async (req, res) => {
  await resetPassword({
    email: textBody(req.body.email, 'email'),
    otp: textBody(req.body.otp, 'otp'),
    newPass: textBody(req.body.newPass, 'newPass'),
    confirmNewPass: textBody(req.body.confirmNewPass, 'confirmNewPass'),
  })
  res.json({ message: 'Reset Pass Successfully !' })
})

authRoutes.get('/api/auth/google/config', (req, res) => {
  res.json({ clientId: getGoogleClientId() })
})

authRoutes.post('/api/auth/google', requireBody, async (req, res) => {
  const idToken = textBody(req.body.idToken, 'idToken')
  try {
    const token = await loginWithGoogle(idToken)
    setTokenCookie(res, token)
    res.json({ message: 'Login successfully' })
  } catch (error) {
    if (error instanceof AppException) {
      res.status(error.status).json({ message: error.message })
      return
    }
    throw error
  }
})
