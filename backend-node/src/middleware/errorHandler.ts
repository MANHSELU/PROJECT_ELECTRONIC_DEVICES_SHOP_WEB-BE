import type { NextFunction, Request, Response } from 'express'
import { AppException } from '../errors/AppException.ts'
import { ERROR_CODES } from '../errors/errorCodes.ts'

const DATA_ERRORS = ['ER_DATA_TOO_LONG', 'ER_DUP_ENTRY', 'ER_WARN_DATA_OUT_OF_RANGE', 'ER_NO_REFERENCED_ROW_2', 'ER_ROW_IS_REFERENCED_2', 'ER_BAD_NULL_ERROR']

export function handleNotFound(req: Request, res: Response) {
  res.status(404).json({ message: 'Not found' })
}

export function handleError(error: any, req: Request, res: Response, next: NextFunction) {
  if (error instanceof AppException) {
    const body: Record<string, unknown> = { code: error.code, message: error.message }
    if ('rows' in error) {
      body.rows = error.rows
    }
    res.status(error.status).json(body)
    return
  }
  if (DATA_ERRORS.includes(error.code)) {
    console.error(error)
    const info = ERROR_CODES.INPUT_INVALID
    res.status(info.status).json({ code: info.code, message: info.message })
    return
  }
  if (error.type === 'entity.parse.failed' || error.code === 'BAD_PARAM') {
    res.status(400).json({ message: 'Dữ liệu gửi lên không đúng định dạng' })
    return
  }
  if (error.code === 'LIMIT_FILE_SIZE' || error.type === 'entity.too.large') {
    res.status(413).json({ message: 'File tải lên quá lớn' })
    return
  }
  console.error(error)
  res.status(500).json({ message: 'Internal server error' })
}
