import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { isBlank, MAX_LINE_TEXT, MAX_NAME, MIN_ADDRESS, MIN_NAME, requireText } from '../utils/inputRules.ts'
import { isValidPhone } from '../utils/orderStatusRules.ts'

const MAX_ADDRESSES = 10

export interface AddressRequest {
  receiverName: string | null
  phone: string | null
  addressLine: string | null
  isDefault: boolean | null
}

function toDTO(address: Row) {
  return {
    id: address.address_id,
    receiverName: address.receiver_name,
    phone: address.phone,
    addressLine: address.address_line,
    isDefault: address.is_default === true,
  }
}

function checkReceiverName(name: string | null): string {
  if (isBlank(name)) {
    throw new AppException('ADDRESS_INVALID_FIELD')
  }
  return requireText(name, 'Tên người nhận', MIN_NAME, MAX_NAME)
}

function checkAddressLine(line: string | null): string {
  if (isBlank(line)) {
    throw new AppException('ADDRESS_INVALID_FIELD')
  }
  return requireText(line, 'Địa chỉ', MIN_ADDRESS, MAX_LINE_TEXT)
}

function checkPhone(value: string | null): string {
  const phone = (value ?? '').trim()
  if (!isValidPhone(phone)) {
    throw new AppException('ADDRESS_INVALID_PHONE')
  }
  return phone
}

async function findMyAddress(userId: number, id: number): Promise<Row> {
  const address = await findOne('SELECT * FROM address WHERE address_id = ? AND user_id = ?', [id, userId])
  if (address === null) {
    throw new AppException('ADDRESS_NOT_FOUND')
  }
  return address
}

async function clearDefault(userId: number): Promise<void> {
  await execute('UPDATE address SET is_default = false WHERE user_id = ? AND is_default = true', [userId])
}

export async function getMyAddresses(userId: number) {
  const addresses = await findAll('SELECT * FROM address WHERE user_id = ? ORDER BY is_default DESC, created_at ASC, address_id ASC', [userId])
  return addresses.map(toDTO)
}

export async function createAddress(userId: number, request: AddressRequest) {
  const receiverName = checkReceiverName(request.receiverName)
  const addressLine = checkAddressLine(request.addressLine)
  const phone = checkPhone(request.phone)
  return await transaction(async () => {
    const count = await findOne('SELECT COUNT(*) AS total FROM address WHERE user_id = ?', [userId])
    const total = count?.total ?? 0
    if (total >= MAX_ADDRESSES) {
      throw new AppException('ADDRESS_LIMIT_REACHED')
    }
    const isDefault = total === 0 || request.isDefault === true
    if (isDefault) {
      await clearDefault(userId)
    }
    const id = await insert('address', {
      user_id: userId,
      receiver_name: receiverName,
      phone: phone,
      address_line: addressLine,
      is_default: isDefault,
      created_at: now(),
    })
    return toDTO(await findMyAddress(userId, id))
  })
}

export async function updateAddress(userId: number, id: number, request: AddressRequest) {
  return await transaction(async () => {
    const address = await findMyAddress(userId, id)
    if (request.receiverName !== null) {
      address.receiver_name = checkReceiverName(request.receiverName)
    }
    if (request.addressLine !== null) {
      address.address_line = checkAddressLine(request.addressLine)
    }
    if (request.phone !== null) {
      address.phone = checkPhone(request.phone)
    }
    if (request.isDefault === true && address.is_default !== true) {
      await clearDefault(userId)
      address.is_default = true
    }
    await execute('UPDATE address SET receiver_name = ?, address_line = ?, phone = ?, is_default = ? WHERE address_id = ?', [
      address.receiver_name,
      address.address_line,
      address.phone,
      address.is_default,
      id,
    ])
    return toDTO(address)
  })
}

export async function deleteAddress(userId: number, id: number): Promise<void> {
  await transaction(async () => {
    const address = await findMyAddress(userId, id)
    await execute('DELETE FROM address WHERE address_id = ?', [id])
    if (address.is_default !== true) {
      return
    }
    const oldest = await findOne('SELECT address_id FROM address WHERE user_id = ? ORDER BY created_at ASC, address_id ASC LIMIT 1', [userId])
    if (oldest !== null) {
      await execute('UPDATE address SET is_default = true WHERE address_id = ?', [oldest.address_id])
    }
  })
}

export async function setDefaultAddress(userId: number, id: number) {
  return await transaction(async () => {
    const address = await findMyAddress(userId, id)
    if (address.is_default !== true) {
      await clearDefault(userId)
      await execute('UPDATE address SET is_default = true WHERE address_id = ?', [id])
      address.is_default = true
    }
    return toDTO(address)
  })
}
