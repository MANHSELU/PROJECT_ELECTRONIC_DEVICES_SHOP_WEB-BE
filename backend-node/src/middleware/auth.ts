import type { NextFunction, Request, Response } from 'express'
import jwt from 'jsonwebtoken'
import { config } from '../config.ts'
import { findOne } from '../db.ts'
import type { Row } from '../db.ts'

export type Role = 'MEMBER' | 'ADMIN' | 'SALE' | 'TECHNICIAN'

declare global {
  namespace Express {
    interface Request {
      user: Row
    }
  }
}

const PUBLIC_PATHS = [
  /^\/api\/(login|logout|register|verify|sendOTP|resetPass)$/,
  /^\/api\/auth\/google(\/config)?$/,
  /^\/api\/(products|categories)(\/.*)?$/,
  /^\/api\/settings\/public$/,
  /^\/api\/payments\/vnpay\/(return|ipn)$/,
  /^\/api\/reviews\/latest$/,
  /^\/api\/vouchers\/active$/,
  /^\/api\/quotes\/view\/.*$/,
]

export function createToken(email: string): string {
  return jwt.sign({}, config.jwtSecret, { algorithm: 'HS256', subject: email, issuer: 'Util', expiresIn: '1h' })
}

export function readTokenEmail(token: string): string | null {
  try {
    const data = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] })
    if (typeof data === 'string' || data.sub === undefined || data.exp === undefined) {
      return null
    }
    return data.sub
  } catch (error) {
    return null
  }
}

function readToken(req: Request): string | null {
  const header = req.headers.authorization
  if (header !== undefined && header.startsWith('Bearer ')) {
    return header.substring(7)
  }
  return req.cookies.token ?? null
}

function isPublic(path: string): boolean {
  for (const pattern of PUBLIC_PATHS) {
    if (pattern.test(path)) {
      return true
    }
  }
  return false
}

export async function authenticate(req: Request, res: Response, next: NextFunction) {
  const token = readToken(req)
  if (token !== null) {
    const email = readTokenEmail(token)
    if (email !== null) {
      const user = await findOne('SELECT * FROM users WHERE email = ?', [email])
      if (user !== null) {
        req.user = user
      }
    }
  }
  if (req.user === undefined && !isPublic(req.path)) {
    res.status(401).json({ message: 'Unauthorized' })
    return
  }
  next()
}

export function allow(...roles: Role[]) {
  return (req: Request, res: Response, next: NextFunction) => {
    if (req.user === undefined) {
      res.status(401).json({ message: 'Unauthorized' })
      return
    }
    if (!roles.includes(req.user.role)) {
      res.status(403).json({ message: 'Forbidden' })
      return
    }
    next()
  }
}
