import multer from 'multer'
import type { Request } from 'express'

const MAX_FILE_SIZE = 5 * 1024 * 1024

export const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
  defParamCharset: 'utf8',
} as multer.Options)

export function getFiles(req: Request, name: string): Express.Multer.File[] {
  const files = (req.files ?? []) as Express.Multer.File[]
  return files.filter((file) => file.fieldname === name)
}

export function readJsonPart(req: Request, name: string): any {
  const files = getFiles(req, name)
  let text = req.body?.[name]
  if (files.length > 0) {
    text = files[0].buffer.toString('utf8')
  }
  if (text === undefined) {
    throw Object.assign(new Error('Thiếu phần ' + name), { code: 'BAD_PARAM' })
  }
  try {
    return JSON.parse(text)
  } catch (error) {
    throw Object.assign(new Error('Phần ' + name + ' không phải JSON'), { code: 'BAD_PARAM' })
  }
}
