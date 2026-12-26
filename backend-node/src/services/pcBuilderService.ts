import { findAll, findOne } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { badValue, intBody } from '../utils/bodyValues.ts'
import { getFirstImageUrl } from './imageService.ts'
import { BUILD_SLOTS, checkParts } from './pcBuildChecker.ts'
import type { BuildSlot, PcPart } from './pcBuildChecker.ts'

const MAX_INT = 2147483647

export interface PcBuildItem {
  productId: number
  quantity: number
}

export function readItems(value: unknown): PcBuildItem[] {
  if (value === null || value === undefined) {
    return []
  }
  if (!Array.isArray(value)) {
    throw badValue('items')
  }
  const items = []
  for (const item of value) {
    if (item !== null && typeof item !== 'object') {
      throw badValue('items')
    }
    items.push({ productId: intBody(item?.productId, 'productId') ?? 0, quantity: intBody(item?.quantity, 'quantity') ?? 0 })
  }
  return items
}

export async function findItemProduct(item: PcBuildItem): Promise<Row> {
  if (item.quantity < 1) {
    throw new AppException('PC_BUILD_ITEM_INVALID')
  }
  const product = await findOne('SELECT * FROM products WHERE product_id = ?', [item.productId])
  if (product === null) {
    throw new AppException('PC_BUILD_ITEM_INVALID')
  }
  return product
}

function parseSlot(text: string | null): BuildSlot | null {
  if (text === null) {
    return null
  }
  const name = text.trim().toUpperCase()
  const info = BUILD_SLOTS.find((item) => item.slot === name)
  return info === undefined ? null : info.slot
}

export async function findCategories(): Promise<Row[]> {
  return await findAll('SELECT * FROM category ORDER BY category_id ASC')
}

export function findSlotOfCategory(categories: Row[], categoryId: number | null): BuildSlot | null {
  let currentId = categoryId
  while (currentId !== null) {
    const category = categories.find((item) => item.category_id === currentId)
    if (category === undefined) {
      return null
    }
    const slot = parseSlot(category.build_slot)
    if (slot !== null) {
      return slot
    }
    currentId = category.parent_id
  }
  return null
}

function collectCategoryIds(categories: Row[], slot: BuildSlot): number[] {
  const ids: number[] = []
  for (const category of categories) {
    if (category.build_slot === slot) {
      ids.push(category.category_id)
    }
  }
  for (const parentId of ids) {
    for (const category of categories) {
      const hasOwnSlot = category.build_slot !== null && category.build_slot !== ''
      if (category.parent_id === parentId && !hasOwnSlot && !ids.includes(category.category_id)) {
        ids.push(category.category_id)
      }
    }
  }
  return ids
}

async function loadPart(categories: Row[], product: Row, quantity: number): Promise<PcPart> {
  const attributes: Record<string, string> = {}
  const rows = await findAll('SELECT * FROM product_attribute WHERE product_id = ?', [product.product_id])
  for (const row of rows) {
    attributes[row.attr_name.trim()] = row.attr_value
  }
  return {
    product: product,
    slot: findSlotOfCategory(categories, product.category_id),
    quantity: quantity,
    price: product.product_price ?? 0,
    attributes: attributes,
  }
}

export async function getSlots() {
  const categories = await findCategories()
  return BUILD_SLOTS.map((info) => ({ slot: info.slot, label: info.label, categoryIds: collectCategoryIds(categories, info.slot) }))
}

function parseIds(text: string | null): number[] {
  const ids = []
  for (const piece of (text ?? '').split(',')) {
    const value = piece.trim()
    if (value === '') {
      continue
    }
    if (!/^[+-]?\d+$/.test(value) || Math.abs(Number(value)) > MAX_INT) {
      throw new AppException('PC_BUILD_ITEM_INVALID')
    }
    ids.push(Number(value))
  }
  return ids
}

async function loadSelectedParts(categories: Row[], selected: string | null, pickingSlot: BuildSlot): Promise<PcPart[]> {
  const parts = []
  for (const productId of parseIds(selected)) {
    const product = await findOne('SELECT * FROM products WHERE product_id = ?', [productId])
    if (product === null) {
      continue
    }
    const part = await loadPart(categories, product, 1)
    if (part.slot !== null && part.slot !== pickingSlot) {
      parts.push(part)
    }
  }
  return parts
}

function findConflictReason(candidate: PcPart, slot: BuildSlot, otherParts: PcPart[]): string {
  const messages = []
  for (const issue of checkParts([...otherParts, candidate]).issues) {
    if (issue.level === 'ERROR' && issue.slots.includes(slot)) {
      messages.push(issue.message)
    }
  }
  return messages.join('; ')
}

export async function getParts(slotText: string, keyword: string | null, selected: string | null) {
  const slot = parseSlot(slotText)
  if (slot === null) {
    throw new AppException('PC_BUILD_SLOT_INVALID')
  }
  const categories = await findCategories()
  const categoryIds = collectCategoryIds(categories, slot)
  if (categoryIds.length === 0) {
    return []
  }
  const like = '%' + (keyword ?? '').trim() + '%'
  const otherParts = await loadSelectedParts(categories, selected, slot)
  const products = await findAll(
    `SELECT * FROM products WHERE is_active = true AND category_id IN (?) AND (product_name LIKE ? OR sku LIKE ?)
     ORDER BY product_name ASC`,
    [categoryIds, like, like],
  )
  const compatibleParts = []
  const incompatibleParts = []
  for (const product of products) {
    const candidate = await loadPart(categories, product, 1)
    const reason = findConflictReason(candidate, slot, otherParts)
    const dto = {
      productId: product.product_id,
      name: product.product_name,
      sku: product.sku,
      price: candidate.price,
      stock: product.quantity,
      imageUrl: await getFirstImageUrl(product.product_id),
      attributes: candidate.attributes,
      compatible: reason === '',
      reason: reason === '' ? null : reason,
    }
    if (dto.compatible) {
      compatibleParts.push(dto)
    } else {
      incompatibleParts.push(dto)
    }
  }
  return [...compatibleParts, ...incompatibleParts]
}

export async function checkBuild(body: any) {
  const items = readItems(body.items)
  const categories = await findCategories()
  const parts = []
  for (const item of items) {
    const product = await findItemProduct(item)
    parts.push(await loadPart(categories, product, item.quantity))
  }
  return checkParts(parts)
}
