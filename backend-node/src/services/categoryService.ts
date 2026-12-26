import { execute, findAll, findOne, insert } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { booleanBody, intBody, textBody } from '../utils/bodyValues.ts'
import { isBlank } from '../utils/inputRules.ts'

const MAX_LEVEL = 3
const BUILD_SLOTS = ['CPU', 'MAINBOARD', 'RAM', 'VGA', 'STORAGE', 'PSU', 'CASE', 'COOLER']

interface CategoryDTO {
  id: number
  name: string
  slug: string
  buildSlot: string | null
  children: CategoryDTO[]
}

function toDTO(category: Row): CategoryDTO {
  return {
    id: category.category_id,
    name: category.category_name,
    slug: category.slug,
    buildSlot: category.build_slot,
    children: [],
  }
}

function readRequest(body: any) {
  return {
    name: textBody(body.name, 'name'),
    buildSlot: textBody(body.buildSlot, 'buildSlot'),
    parentId: intBody(body.parentId, 'parentId'),
    sortOrder: intBody(body.sortOrder, 'sortOrder'),
    moveToRoot: booleanBody(body.moveToRoot, 'moveToRoot') ?? false,
  }
}

export function toSlug(text: string): string {
  let result = text.trim().toLowerCase()
  result = result.replaceAll('đ', 'd')
  result = result.normalize('NFD').replace(/\p{M}/gu, '')
  result = result.replace(/[^a-z0-9]+/g, '-')
  return result.replace(/^-+|-+$/g, '')
}

function getValidName(name: string | null): string {
  if (name === null || isBlank(name)) {
    throw new AppException('CATEGORY_NAME_REQUIRED')
  }
  return name.trim()
}

function getValidBuildSlot(text: string): string | null {
  const slot = text.trim().toUpperCase()
  if (slot === '') {
    return null
  }
  if (!BUILD_SLOTS.includes(slot)) {
    throw new AppException('CATEGORY_BUILD_SLOT_INVALID')
  }
  return slot
}

async function createUniqueSlug(name: string): Promise<string> {
  const baseSlug = toSlug(name)
  let slug = baseSlug
  let number = 2
  while ((await findOne('SELECT category_id FROM category WHERE slug = ?', [slug])) !== null) {
    slug = baseSlug + '-' + number
    number++
  }
  return slug
}

async function findCategory(id: number): Promise<Row> {
  const category = await findOne('SELECT * FROM category WHERE category_id = ?', [id])
  if (category === null) {
    throw new AppException('CATEGORY_NOT_EXISTED')
  }
  return category
}

export async function findCategoryPath(categoryId: number | null): Promise<Row[]> {
  const path: Row[] = []
  let currentId = categoryId
  while (currentId !== null) {
    const category = await findCategory(currentId)
    path.unshift(category)
    currentId = category.parent_id
  }
  return path
}

async function getHeight(categoryId: number): Promise<number> {
  let maxChildHeight = 0
  const children = await findAll('SELECT category_id FROM category WHERE parent_id = ?', [categoryId])
  for (const child of children) {
    const childHeight = await getHeight(child.category_id)
    if (childHeight > maxChildHeight) {
      maxChildHeight = childHeight
    }
  }
  return maxChildHeight + 1
}

async function checkNewParent(categoryId: number, parentId: number): Promise<void> {
  const parentPath = await findCategoryPath(parentId)
  for (const category of parentPath) {
    if (category.category_id === categoryId) {
      throw new AppException('CATEGORY_CYCLE')
    }
  }
  if (parentPath.length + (await getHeight(categoryId)) > MAX_LEVEL) {
    throw new AppException('CATEGORY_TOO_DEEP')
  }
}

export async function collectWithDescendants(rootId: number): Promise<number[]> {
  const categories = await findAll('SELECT category_id, parent_id FROM category')
  const root = categories.find((category) => category.category_id === rootId)
  if (root === undefined) {
    throw new AppException('CATEGORY_NOT_FOUND')
  }
  const ids = [rootId]
  for (let i = 0; i < ids.length; i++) {
    for (const category of categories) {
      if (category.parent_id === ids[i]) {
        ids.push(category.category_id)
      }
    }
  }
  return ids
}

export async function getCategoryTree(): Promise<CategoryDTO[]> {
  const categories = await findAll('SELECT * FROM category ORDER BY sort_order ASC, category_name ASC')
  const dtoById = new Map<number, CategoryDTO>()
  for (const category of categories) {
    dtoById.set(category.category_id, toDTO(category))
  }
  const roots: CategoryDTO[] = []
  for (const category of categories) {
    const dto = dtoById.get(category.category_id) as CategoryDTO
    if (category.parent_id === null) {
      roots.push(dto)
    } else {
      dtoById.get(category.parent_id)?.children.push(dto)
    }
  }
  return roots
}

export async function createCategory(body: any): Promise<CategoryDTO> {
  const request = readRequest(body)
  const name = getValidName(request.name)
  const slug = await createUniqueSlug(name)
  let buildSlot: string | null = null
  if (request.buildSlot !== null) {
    buildSlot = getValidBuildSlot(request.buildSlot)
  }
  if (request.parentId !== null) {
    const parentPath = await findCategoryPath(request.parentId)
    if (parentPath.length + 1 > MAX_LEVEL) {
      throw new AppException('CATEGORY_TOO_DEEP')
    }
  }
  const id = await insert('category', {
    category_name: name,
    slug: slug,
    sort_order: request.sortOrder ?? 0,
    build_slot: buildSlot,
    parent_id: request.parentId,
  })
  return toDTO(await findCategory(id))
}

export async function updateCategory(id: number, body: any): Promise<CategoryDTO> {
  const request = readRequest(body)
  const category = await findCategory(id)
  if (request.name !== null) {
    const name = getValidName(request.name)
    if (name !== category.category_name) {
      category.category_name = name
      category.slug = await createUniqueSlug(name)
    }
  }
  if (request.sortOrder !== null) {
    category.sort_order = request.sortOrder
  }
  if (request.buildSlot !== null) {
    category.build_slot = getValidBuildSlot(request.buildSlot)
  }
  if (request.moveToRoot) {
    category.parent_id = null
  } else if (request.parentId !== null) {
    await checkNewParent(id, request.parentId)
    category.parent_id = request.parentId
  }
  await execute('UPDATE category SET category_name = ?, slug = ?, sort_order = ?, build_slot = ?, parent_id = ? WHERE category_id = ?', [
    category.category_name,
    category.slug,
    category.sort_order,
    category.build_slot,
    category.parent_id,
    id,
  ])
  return toDTO(category)
}

export async function deleteCategory(id: number): Promise<void> {
  await findCategory(id)
  const child = await findOne('SELECT category_id FROM category WHERE parent_id = ? LIMIT 1', [id])
  if (child !== null) {
    throw new AppException('CATEGORY_HAS_CHILDREN')
  }
  const product = await findOne('SELECT product_id FROM products WHERE category_id = ? LIMIT 1', [id])
  if (product !== null) {
    throw new AppException('CATEGORY_HAS_PRODUCTS')
  }
  await execute('DELETE FROM category WHERE category_id = ?', [id])
}
