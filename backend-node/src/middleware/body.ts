import type { NextFunction, Request, Response } from 'express'

export function requireBody(req: Request, res: Response, next: NextFunction) {
  if (req.body === undefined || req.body === null || typeof req.body !== 'object' || Array.isArray(req.body)) {
    res.status(400).json({ message: 'Thiếu dữ liệu gửi lên' })
    return
  }
  next()
}
