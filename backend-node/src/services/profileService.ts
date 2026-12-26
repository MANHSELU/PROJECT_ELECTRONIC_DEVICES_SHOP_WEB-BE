import { execute } from '../db.ts'
import type { Row } from '../db.ts'
import { isBlank, MAX_LINE_TEXT, MAX_NAME, MIN_NAME, optionalText, requirePhone, requireText } from '../utils/inputRules.ts'

export interface ProfileRequest {
  userName: string | null
  phone: string | null
  address: string | null
}

export function toProfileDTO(user: Row) {
  return {
    email: user.email,
    userName: user.user_name,
    role: user.role,
    address: user.address,
    phone: user.phone,
  }
}

export async function updateProfile(userId: number, request: ProfileRequest): Promise<void> {
  const name = requireText(request.userName, 'Họ tên', MIN_NAME, MAX_NAME)
  let phone = request.phone
  if (!isBlank(phone)) {
    phone = requirePhone(phone)
  }
  optionalText(request.address, 'Địa chỉ', MAX_LINE_TEXT)
  await execute('UPDATE users SET user_name = ?, phone = ?, address = ? WHERE user_id = ?', [name, phone, request.address, userId])
}
