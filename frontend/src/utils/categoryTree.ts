import type { CategoryNode } from '../types/admin'

export const MAX_CATEGORY_LEVEL = 3

export interface FlatCategory {
  id: number
  name: string
  slug: string
  level: number
  parentId: number | null
  childCount: number
  buildSlot: string | null
}

export function flattenTree(nodes: CategoryNode[], level: number, parentId: number | null, result: FlatCategory[]) {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    result.push({
      id: node.id,
      name: node.name,
      slug: node.slug,
      level: level,
      parentId: parentId,
      childCount: node.children.length,
      buildSlot: node.buildSlot,
    })
    flattenTree(node.children, level + 1, node.id, result)
  }
}

function collectIds(list: FlatCategory[], rootId: number): number[] {
  const ids: number[] = [rootId]
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (item.parentId !== null && ids.includes(item.parentId)) {
      ids.push(item.id)
    }
  }
  return ids
}

function subtreeDepth(list: FlatCategory[], rootId: number): number {
  const ids = collectIds(list, rootId)
  let rootLevel = 1
  let maxLevel = 1
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === rootId) {
      rootLevel = list[i].level
    }
    if (ids.includes(list[i].id) && list[i].level > maxLevel) {
      maxLevel = list[i].level
    }
  }
  return maxLevel - rootLevel + 1
}

export function getParentOptions(list: FlatCategory[], editingId: number | null): FlatCategory[] {
  let blockedIds: number[] = []
  let depth = 1
  if (editingId !== null) {
    blockedIds = collectIds(list, editingId)
    depth = subtreeDepth(list, editingId)
  }
  const options: FlatCategory[] = []
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (!blockedIds.includes(item.id) && item.level + depth <= MAX_CATEGORY_LEVEL) {
      options.push(item)
    }
  }
  return options
}

function getCollapsedRows(list: FlatCategory[], collapsedIds: number[]): FlatCategory[] {
  const hiddenIds: number[] = []
  const rows: FlatCategory[] = []
  for (let i = 0; i < list.length; i++) {
    const item = list[i]
    if (item.parentId !== null && (collapsedIds.includes(item.parentId) || hiddenIds.includes(item.parentId))) {
      hiddenIds.push(item.id)
    } else {
      rows.push(item)
    }
  }
  return rows
}

function getSearchRows(list: FlatCategory[], keyword: string): FlatCategory[] {
  const keepIds: number[] = []
  for (let i = list.length - 1; i >= 0; i--) {
    const item = list[i]
    const matched = item.name.toLowerCase().includes(keyword) || item.slug.toLowerCase().includes(keyword)
    if (matched && !keepIds.includes(item.id)) {
      keepIds.push(item.id)
    }
    if (keepIds.includes(item.id) && item.parentId !== null) {
      keepIds.push(item.parentId)
    }
  }
  const rows: FlatCategory[] = []
  for (let i = 0; i < list.length; i++) {
    if (keepIds.includes(list[i].id)) {
      rows.push(list[i])
    }
  }
  return rows
}

export function getVisibleRows(list: FlatCategory[], collapsedIds: number[], keyword: string): FlatCategory[] {
  const text = keyword.trim().toLowerCase()
  if (text === '') {
    return getCollapsedRows(list, collapsedIds)
  }
  return getSearchRows(list, text)
}
