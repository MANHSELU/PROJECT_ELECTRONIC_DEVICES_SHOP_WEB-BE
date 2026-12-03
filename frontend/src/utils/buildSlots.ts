import type { CategoryNode } from '../types/admin'

export const BUILD_SLOT_OPTIONS: { value: string; label: string }[] = [
  { value: 'CPU', label: 'CPU' },
  { value: 'MAINBOARD', label: 'Mainboard' },
  { value: 'RAM', label: 'RAM' },
  { value: 'VGA', label: 'Card màn hình' },
  { value: 'STORAGE', label: 'Ổ cứng' },
  { value: 'PSU', label: 'Nguồn' },
  { value: 'CASE', label: 'Vỏ case' },
  { value: 'COOLER', label: 'Tản nhiệt' },
]

export function getSlotAttributeHint(slot: string): string[] {
  if (slot === 'CPU') {
    return ['Socket (ví dụ LGA1700, AM5)', 'TDP (W) (ví dụ 65)']
  }
  if (slot === 'MAINBOARD') {
    return ['Socket', 'Loại RAM (DDR4 hoặc DDR5)', 'Chuẩn mainboard (ATX, mATX, ITX)', 'Số khe RAM (ví dụ 4)']
  }
  if (slot === 'RAM') {
    return ['Loại RAM (DDR4 hoặc DDR5)']
  }
  if (slot === 'VGA') {
    return ['TDP (W) (ví dụ 220)']
  }
  if (slot === 'PSU') {
    return ['Công suất (W) (ví dụ 650)']
  }
  if (slot === 'CASE') {
    return ['Hỗ trợ mainboard (danh sách, ví dụ ATX, mATX, ITX)']
  }
  if (slot === 'COOLER') {
    return ['Socket (danh sách, ví dụ LGA1700, AM5, AM4)']
  }
  return []
}

export function isMultiSlot(slot: string): boolean {
  return slot === 'RAM' || slot === 'STORAGE'
}

export function findCategoryBuildSlot(nodes: CategoryNode[], categoryId: number, parentSlot: string | null): string | null {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    let slot = parentSlot
    if (node.buildSlot !== null && node.buildSlot !== '') {
      slot = node.buildSlot
    }
    if (node.id === categoryId) {
      return slot
    }
    const found = findCategoryBuildSlot(node.children, categoryId, slot)
    if (found !== null) {
      return found
    }
  }
  return null
}

export function getSlotLabel(slot: string): string {
  for (let i = 0; i < BUILD_SLOT_OPTIONS.length; i++) {
    if (BUILD_SLOT_OPTIONS[i].value === slot) {
      return BUILD_SLOT_OPTIONS[i].label
    }
  }
  return slot
}
