import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { isBlank, MAX_NOTE, optionalText, requirePhone, requireText } from '../utils/inputRules.ts'

export interface SupplierRequest {
  name?: string | null
  phone?: string | null
  zalo?: string | null
  note?: string | null
  isActive?: boolean | null
}

function toDTO(supplier: Row) {
  return {
    id: supplier.supplier_id,
    name: supplier.name,
    phone: supplier.phone,
    zalo: supplier.zalo,
    note: supplier.note,
    isActive: supplier.is_active,
    createdAt: supplier.created_at,
  }
}

async function findSupplier(id: number): Promise<Row> {
  const supplier = await findOne('SELECT * FROM supplier WHERE supplier_id = ?', [id])
  if (supplier === null) {
    throw new AppException('SUPPLIER_NOT_FOUND')
  }
  return supplier
}

function checkName(name: string | null | undefined): string {
  if (isBlank(name)) {
    throw new AppException('SUPPLIER_NAME_REQUIRED')
  }
  return requireText(name, 'Tên nhà cung cấp', 1, 200)
}

function checkPhone(phone: string | null | undefined): string | null {
  if (isBlank(phone)) {
    return null
  }
  return requirePhone(phone)
}

export async function getSuppliers(keyword: string | null, activeOnly: boolean) {
  const like = '%' + (keyword ?? '').trim() + '%'
  let sql = 'SELECT * FROM supplier WHERE (name LIKE ? OR phone LIKE ?)'
  if (activeOnly) {
    sql += ' AND is_active = true'
  }
  sql += ' ORDER BY name ASC, supplier_id ASC'
  const suppliers = await findAll(sql, [like, like])
  return suppliers.map(toDTO)
}

export async function getSupplier(id: number) {
  return toDTO(await findSupplier(id))
}

export async function createSupplier(request: SupplierRequest) {
  const id = await insert('supplier', {
    name: checkName(request.name),
    phone: checkPhone(request.phone),
    zalo: optionalText(request.zalo, 'Zalo', 200),
    note: optionalText(request.note, 'Ghi chú', MAX_NOTE),
    is_active: request.isActive ?? true,
    created_at: now(),
  })
  return await getSupplier(id)
}

export async function updateSupplier(id: number, request: SupplierRequest) {
  const supplier = await findSupplier(id)
  if (request.name !== undefined && request.name !== null) {
    supplier.name = checkName(request.name)
  }
  if (request.phone !== undefined && request.phone !== null) {
    supplier.phone = checkPhone(request.phone)
  }
  if (request.zalo !== undefined && request.zalo !== null) {
    supplier.zalo = optionalText(request.zalo, 'Zalo', 200)
  }
  if (request.note !== undefined && request.note !== null) {
    supplier.note = optionalText(request.note, 'Ghi chú', MAX_NOTE)
  }
  if (request.isActive !== undefined && request.isActive !== null) {
    supplier.is_active = request.isActive
  }
  await execute('UPDATE supplier SET name = ?, phone = ?, zalo = ?, note = ?, is_active = ? WHERE supplier_id = ?', [
    supplier.name,
    supplier.phone,
    supplier.zalo,
    supplier.note,
    supplier.is_active,
    id,
  ])
  return toDTO(supplier)
}
