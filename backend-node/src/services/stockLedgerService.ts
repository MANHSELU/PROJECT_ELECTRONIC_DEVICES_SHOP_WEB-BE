import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { now } from '../utils/dates.ts'
import { isBlank } from '../utils/inputRules.ts'
import { toPage } from '../utils/page.ts'

export type MovementType = 'RECEIPT' | 'SALE' | 'ORDER_CANCEL_RETURN' | 'DEFECT' | 'ADJUSTMENT' | 'RECEIPT_CANCEL' | 'WARRANTY_REPLACE'

const INITIAL_STOCK_REASON = 'Tồn đầu kỳ'
const MOVEMENT_SQL = 'SELECT m.*, u.user_name AS actor_name FROM stock_movement m LEFT JOIN users u ON u.user_id = m.created_by'

function toDTO(movement: Row) {
  return {
    id: movement.movement_id,
    type: movement.movement_type,
    quantityChange: movement.quantity_change,
    quantityAfter: movement.quantity_after,
    reason: movement.reason,
    refType: movement.ref_type,
    refId: movement.ref_id,
    createdBy: movement.actor_name,
    createdAt: movement.created_at,
  }
}

async function findActorId(actorEmail: string | null): Promise<number | null> {
  if (isBlank(actorEmail)) {
    return null
  }
  const user = await findOne('SELECT user_id FROM users WHERE email = ?', [actorEmail])
  return user === null ? null : user.user_id
}

async function writeMovement(productId: number, change: number, type: MovementType, refType: string, refId: number, actorEmail: string | null, reason: string | null): Promise<void> {
  const product = await findOne('SELECT quantity FROM products WHERE product_id = ?', [productId])
  await insert('stock_movement', {
    product_id: productId,
    movement_type: type,
    quantity_change: change,
    quantity_after: product?.quantity ?? 0,
    reason: reason,
    ref_type: refType,
    ref_id: refId,
    created_by: await findActorId(actorEmail),
    created_at: now(),
  })
}

export async function increase(productId: number, quantity: number, type: MovementType, refType: string, refId: number, actorEmail: string | null, reason: string | null): Promise<void> {
  if (productId === null || quantity < 1) {
    throw new AppException('STOCK_CHANGE_INVALID')
  }
  await transaction(async () => {
    await execute('UPDATE products SET quantity = quantity + ? WHERE product_id = ?', [quantity, productId])
    await writeMovement(productId, quantity, type, refType, refId, actorEmail, reason)
  })
}

export async function decrease(productId: number, quantity: number, type: MovementType, refType: string, refId: number, actorEmail: string | null, reason: string | null): Promise<boolean> {
  if (productId === null || quantity < 1) {
    return false
  }
  return await transaction(async () => {
    const result = await execute('UPDATE products SET quantity = quantity - ? WHERE product_id = ? AND quantity >= ?', [quantity, productId, quantity])
    if (result.affectedRows === 0) {
      return false
    }
    await writeMovement(productId, -quantity, type, refType, refId, actorEmail, reason)
    return true
  })
}

export async function recordInitialStock(productId: number, quantity: number, actorEmail: string | null): Promise<void> {
  if (quantity < 1) {
    return
  }
  await insert('stock_movement', {
    product_id: productId,
    movement_type: 'ADJUSTMENT',
    quantity_change: quantity,
    quantity_after: quantity,
    reason: INITIAL_STOCK_REASON,
    ref_type: 'PRODUCT',
    ref_id: productId,
    created_by: await findActorId(actorEmail),
    created_at: now(),
  })
}

export async function findNewestMovement(productId: number) {
  const movement = await findOne(MOVEMENT_SQL + ' WHERE m.product_id = ? ORDER BY m.movement_id DESC LIMIT 1', [productId])
  return movement === null ? null : toDTO(movement)
}

export async function listMovements(productId: number, page: number, size: number) {
  if (page < 0 || size < 1 || size > 100) {
    throw new AppException('STOCK_PAGING_INVALID')
  }
  const product = await findOne('SELECT product_id FROM products WHERE product_id = ?', [productId])
  if (product === null) {
    throw new AppException('PRODUCT_NOT_FOUND')
  }
  const rows = await findAll(MOVEMENT_SQL + ' WHERE m.product_id = ? ORDER BY m.movement_id DESC LIMIT ? OFFSET ?', [productId, size, page * size])
  const count = await findOne('SELECT COUNT(*) AS total FROM stock_movement WHERE product_id = ?', [productId])
  return toPage(rows.map(toDTO), page, size, count?.total)
}
