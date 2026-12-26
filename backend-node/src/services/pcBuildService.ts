import { execute, findAll, findOne, insert, transaction } from '../db.ts'
import type { Row } from '../db.ts'
import { AppException } from '../errors/AppException.ts'
import { booleanBody, textBody } from '../utils/bodyValues.ts'
import { now } from '../utils/dates.ts'
import { timeText } from '../utils/timeText.ts'
import { getFirstImageUrl } from './imageService.ts'
import { findCategories, findItemProduct, findSlotOfCategory, readItems } from './pcBuilderService.ts'
import type { PcBuildItem } from './pcBuilderService.ts'

const BUILD_SQL = 'SELECT b.*, u.user_name AS creator_name FROM pc_build b LEFT JOIN users u ON u.user_id = b.created_by'

interface PcBuildRequest {
  name: string
  note: string | null
  template: boolean
  items: PcBuildItem[]
}

function readRequest(body: any): PcBuildRequest {
  return {
    name: (textBody(body.name, 'name') ?? '').trim(),
    note: textBody(body.note, 'note'),
    template: booleanBody(body.template, 'template') === true,
    items: readItems(body.items),
  }
}

async function checkRequest(request: PcBuildRequest): Promise<void> {
  if (request.name === '' || request.items.length === 0) {
    throw new AppException('PC_BUILD_NAME_REQUIRED')
  }
  for (const item of request.items) {
    await findItemProduct(item)
  }
}

function canAccess(build: Row, user: Row): boolean {
  return build.is_template === true || build.created_by === user.user_id
}

async function findBuild(id: number, user: Row): Promise<Row> {
  const build = await findOne(BUILD_SQL + ' WHERE b.pc_build_id = ?', [id])
  if (build === null) {
    throw new AppException('PC_BUILD_NOT_FOUND')
  }
  if (!canAccess(build, user)) {
    throw new AppException('PC_BUILD_FORBIDDEN')
  }
  return build
}

async function toBuildDTO(build: Row, user: Row, categories: Row[]) {
  const rows = await findAll(
    `SELECT l.quantity AS line_quantity, p.* FROM pc_build_line l JOIN products p ON p.product_id = l.product_id
     WHERE l.pc_build_id = ? ORDER BY l.sort_order ASC`,
    [build.pc_build_id],
  )
  const lines = []
  let total = 0
  for (const row of rows) {
    lines.push({
      productId: row.product_id,
      name: row.product_name,
      sku: row.sku,
      slot: findSlotOfCategory(categories, row.category_id),
      quantity: row.line_quantity,
      price: row.product_price,
      stock: row.quantity,
      active: row.is_active,
      imageUrl: await getFirstImageUrl(row.product_id),
    })
    total += (row.product_price ?? 0) * row.line_quantity
  }
  return {
    id: build.pc_build_id,
    name: build.name,
    note: build.note,
    template: build.is_template === true,
    createdById: build.created_by,
    createdByName: build.creator_name,
    createdAt: timeText(build.created_at),
    updatedAt: timeText(build.updated_at),
    canEdit: canAccess(build, user),
    total: total,
    lines: lines,
  }
}

async function saveLines(buildId: number, items: PcBuildItem[]): Promise<void> {
  for (let i = 0; i < items.length; i++) {
    await insert('pc_build_line', {
      pc_build_id: buildId,
      product_id: items[i].productId,
      quantity: items[i].quantity,
      sort_order: i + 1,
    })
  }
}

export async function listBuilds(user: Row) {
  const builds = await findAll(BUILD_SQL + ' WHERE b.is_template = true OR b.created_by = ? ORDER BY b.pc_build_id DESC', [user.user_id])
  const categories = await findCategories()
  const result = []
  for (const build of builds) {
    result.push(await toBuildDTO(build, user, categories))
  }
  return result
}

export async function getBuild(user: Row, id: number) {
  const build = await findBuild(id, user)
  return await toBuildDTO(build, user, await findCategories())
}

export async function createBuild(user: Row, body: any) {
  const request = readRequest(body)
  return await transaction(async () => {
    await checkRequest(request)
    const id = await insert('pc_build', {
      name: request.name,
      note: request.note,
      is_template: request.template,
      created_by: user.user_id,
      created_at: now(),
    })
    await saveLines(id, request.items)
    return await getBuild(user, id)
  })
}

export async function updateBuild(user: Row, id: number, body: any) {
  const request = readRequest(body)
  return await transaction(async () => {
    const build = await findBuild(id, user)
    await checkRequest(request)
    build.name = request.name
    build.note = request.note
    build.is_template = request.template
    build.updated_at = now()
    await execute('UPDATE pc_build SET name = ?, note = ?, is_template = ?, updated_at = ? WHERE pc_build_id = ?', [
      build.name,
      build.note,
      build.is_template,
      build.updated_at,
      id,
    ])
    await execute('DELETE FROM pc_build_line WHERE pc_build_id = ?', [id])
    await saveLines(id, request.items)
    return await toBuildDTO(build, user, await findCategories())
  })
}

export async function deleteBuild(user: Row, id: number): Promise<void> {
  await transaction(async () => {
    await findBuild(id, user)
    await execute('DELETE FROM pc_build_line WHERE pc_build_id = ?', [id])
    await execute('DELETE FROM pc_build WHERE pc_build_id = ?', [id])
  })
}
