import { ERROR_CODES } from './errorCodes.ts'
import type { ErrorName } from './errorCodes.ts'

export class AppException extends Error {
  code: number
  status: number

  constructor(name: ErrorName, message?: string) {
    super(message ?? ERROR_CODES[name].message)
    this.code = ERROR_CODES[name].code
    this.status = ERROR_CODES[name].status
  }
}
