import type { Row } from '../db.ts'

export type BuildSlot = 'CPU' | 'MAINBOARD' | 'RAM' | 'VGA' | 'STORAGE' | 'PSU' | 'CASE' | 'COOLER'

interface SlotInfo {
  slot: BuildSlot
  label: string
  allowMany: boolean
  required: boolean
}

export interface PcPart {
  product: Row
  slot: BuildSlot | null
  quantity: number
  price: number
  attributes: Record<string, string>
}

export interface PcBuildIssue {
  level: 'ERROR' | 'WARNING'
  message: string
  slots: BuildSlot[]
}

export const BUILD_SLOTS: SlotInfo[] = [
  { slot: 'CPU', label: 'CPU', allowMany: false, required: true },
  { slot: 'MAINBOARD', label: 'Mainboard', allowMany: false, required: true },
  { slot: 'RAM', label: 'RAM', allowMany: true, required: true },
  { slot: 'VGA', label: 'Card màn hình', allowMany: false, required: false },
  { slot: 'STORAGE', label: 'Ổ cứng', allowMany: true, required: true },
  { slot: 'PSU', label: 'Nguồn', allowMany: false, required: true },
  { slot: 'CASE', label: 'Vỏ case', allowMany: false, required: false },
  { slot: 'COOLER', label: 'Tản nhiệt', allowMany: false, required: false },
]

const ATTR_SOCKET = 'Socket'
const ATTR_RAM_TYPE = 'Loại RAM'
const ATTR_TDP = 'TDP (W)'
const ATTR_PSU_WATT = 'Công suất (W)'
const ATTR_FORM_FACTOR = 'Chuẩn mainboard'
const ATTR_CASE_SUPPORT = 'Hỗ trợ mainboard'
const ATTR_RAM_SLOTS = 'Số khe RAM'
const BASE_WATT = 80

function findFirst(parts: PcPart[], slot: BuildSlot): PcPart | null {
  return parts.find((part) => part.slot === slot) ?? null
}

function addMissingAttribute(part: PcPart, name: string, issues: PcBuildIssue[]): void {
  const message = 'Thiếu thông số "' + name + '" của ' + part.product.product_name + ' nên không kiểm tra được'
  for (const issue of issues) {
    if (issue.message === message) {
      return
    }
  }
  issues.push({ level: 'WARNING', message: message, slots: part.slot === null ? [] : [part.slot] })
}

function getAttribute(part: PcPart, name: string): string | null {
  const value = part.attributes[name]
  if (value === undefined || value === null || value.trim() === '') {
    return null
  }
  return value.trim()
}

function readAttribute(part: PcPart, name: string, issues: PcBuildIssue[]): string | null {
  const value = getAttribute(part, name)
  if (value === null) {
    addMissingAttribute(part, name, issues)
  }
  return value
}

function splitList(text: string): string[] {
  const values = []
  for (const piece of text.split(',')) {
    const value = piece.trim().toLowerCase()
    if (value !== '') {
      values.push(value)
    }
  }
  return values
}

function hasCommonValue(first: string, second: string): boolean {
  const secondValues = splitList(second)
  for (const value of splitList(first)) {
    if (secondValues.includes(value)) {
      return true
    }
  }
  return false
}

function parseNumber(text: string | null): number {
  if (text === null) {
    return -1
  }
  const digits = text.match(/\d+/)
  if (digits === null || digits[0].length > 6) {
    return -1
  }
  return Number(digits[0])
}

function checkMissingSlots(parts: PcPart[], issues: PcBuildIssue[]): void {
  for (const info of BUILD_SLOTS) {
    if (info.required && findFirst(parts, info.slot) === null) {
      issues.push({ level: 'WARNING', message: 'Chưa chọn ' + info.label, slots: [info.slot] })
    }
  }
}

function checkSingleSlots(parts: PcPart[], issues: PcBuildIssue[]): void {
  for (const info of BUILD_SLOTS) {
    if (info.allowMany) {
      continue
    }
    let count = 0
    for (const part of parts) {
      if (part.slot === info.slot) {
        count += part.quantity
      }
    }
    if (count > 1) {
      issues.push({ level: 'ERROR', message: 'Chỉ được chọn một ' + info.label, slots: [info.slot] })
    }
  }
}

function checkUnknownParts(parts: PcPart[], issues: PcBuildIssue[]): void {
  for (const part of parts) {
    if (part.slot === null) {
      issues.push({ level: 'WARNING', message: part.product.product_name + ' không thuộc nhóm linh kiện Build PC nào', slots: [] })
    }
  }
}

function checkCpuSocket(cpu: PcPart | null, mainboard: PcPart | null, issues: PcBuildIssue[]): void {
  if (cpu === null || mainboard === null) {
    return
  }
  const cpuSocket = readAttribute(cpu, ATTR_SOCKET, issues)
  const boardSocket = readAttribute(mainboard, ATTR_SOCKET, issues)
  if (cpuSocket === null || boardSocket === null) {
    return
  }
  if (!hasCommonValue(cpuSocket, boardSocket)) {
    const message = 'Socket CPU (' + cpuSocket + ') không khớp với socket mainboard (' + boardSocket + ')'
    issues.push({ level: 'ERROR', message: message, slots: ['CPU', 'MAINBOARD'] })
  }
}

function checkRamType(parts: PcPart[], mainboard: PcPart | null, issues: PcBuildIssue[]): void {
  if (mainboard === null) {
    return
  }
  for (const part of parts) {
    if (part.slot !== 'RAM') {
      continue
    }
    const boardTypes = readAttribute(mainboard, ATTR_RAM_TYPE, issues)
    const ramType = readAttribute(part, ATTR_RAM_TYPE, issues)
    if (boardTypes === null || ramType === null) {
      continue
    }
    if (!hasCommonValue(ramType, boardTypes)) {
      const message = 'RAM ' + part.product.product_name + ' là ' + ramType + ' nhưng mainboard chỉ hỗ trợ ' + boardTypes
      issues.push({ level: 'ERROR', message: message, slots: ['RAM', 'MAINBOARD'] })
    }
  }
}

function checkRamSlots(parts: PcPart[], mainboard: PcPart | null, issues: PcBuildIssue[]): void {
  let ramSticks = 0
  for (const part of parts) {
    if (part.slot === 'RAM') {
      ramSticks += part.quantity
    }
  }
  if (mainboard === null || ramSticks === 0) {
    return
  }
  const slotText = readAttribute(mainboard, ATTR_RAM_SLOTS, issues)
  if (slotText === null) {
    return
  }
  const ramSlots = parseNumber(slotText)
  if (ramSlots < 0) {
    addMissingAttribute(mainboard, ATTR_RAM_SLOTS, issues)
    return
  }
  if (ramSticks > ramSlots) {
    const message = 'Số thanh RAM (' + ramSticks + ') nhiều hơn số khe RAM của mainboard (' + ramSlots + ')'
    issues.push({ level: 'ERROR', message: message, slots: ['RAM', 'MAINBOARD'] })
  }
}

function checkCooler(cpu: PcPart | null, cooler: PcPart | null, issues: PcBuildIssue[]): void {
  if (cpu === null || cooler === null) {
    return
  }
  const cpuSocket = readAttribute(cpu, ATTR_SOCKET, issues)
  const coolerSockets = readAttribute(cooler, ATTR_SOCKET, issues)
  if (cpuSocket === null || coolerSockets === null) {
    return
  }
  if (!hasCommonValue(cpuSocket, coolerSockets)) {
    const message = 'Tản nhiệt ' + cooler.product.product_name + ' không ghi hỗ trợ socket ' + cpuSocket
    issues.push({ level: 'WARNING', message: message, slots: ['COOLER', 'CPU'] })
  }
}

function checkCase(pcCase: PcPart | null, mainboard: PcPart | null, issues: PcBuildIssue[]): void {
  if (pcCase === null || mainboard === null) {
    return
  }
  const formFactor = readAttribute(mainboard, ATTR_FORM_FACTOR, issues)
  const caseSupport = readAttribute(pcCase, ATTR_CASE_SUPPORT, issues)
  if (formFactor === null || caseSupport === null) {
    return
  }
  if (!hasCommonValue(formFactor, caseSupport)) {
    const message = 'Vỏ case ' + pcCase.product.product_name + ' không hỗ trợ mainboard chuẩn ' + formFactor
    issues.push({ level: 'ERROR', message: message, slots: ['CASE', 'MAINBOARD'] })
  }
}

function estimateWatt(parts: PcPart[], issues: PcBuildIssue[]): number {
  let watt = BASE_WATT
  for (const part of parts) {
    if (part.slot !== 'CPU' && part.slot !== 'VGA') {
      continue
    }
    const tdp = parseNumber(getAttribute(part, ATTR_TDP))
    if (tdp < 0) {
      addMissingAttribute(part, ATTR_TDP, issues)
      continue
    }
    watt += tdp * part.quantity
  }
  return watt
}

function recommendWatt(estimatedWatt: number): number {
  return Math.ceil((estimatedWatt * 13) / 500) * 50
}

function checkPsu(psu: PcPart | null, recommendedWatt: number, issues: PcBuildIssue[]): void {
  if (psu === null) {
    return
  }
  const psuWatt = parseNumber(getAttribute(psu, ATTR_PSU_WATT))
  if (psuWatt < 0) {
    addMissingAttribute(psu, ATTR_PSU_WATT, issues)
    return
  }
  if (psuWatt < recommendedWatt) {
    const message = 'Nguồn ' + psuWatt + 'W thấp hơn công suất khuyến nghị ' + recommendedWatt + 'W'
    issues.push({ level: 'ERROR', message: message, slots: ['PSU'] })
  }
}

function checkStock(parts: PcPart[], issues: PcBuildIssue[]): void {
  for (const part of parts) {
    if (part.quantity > part.product.quantity) {
      const message = part.product.product_name + ': Thiếu hàng, sẽ đặt NCC'
      issues.push({ level: 'WARNING', message: message, slots: part.slot === null ? [] : [part.slot] })
    }
  }
}

export function checkParts(parts: PcPart[]) {
  const issues: PcBuildIssue[] = []
  const cpu = findFirst(parts, 'CPU')
  const mainboard = findFirst(parts, 'MAINBOARD')
  checkMissingSlots(parts, issues)
  checkSingleSlots(parts, issues)
  checkUnknownParts(parts, issues)
  checkCpuSocket(cpu, mainboard, issues)
  checkRamType(parts, mainboard, issues)
  checkRamSlots(parts, mainboard, issues)
  checkCooler(cpu, findFirst(parts, 'COOLER'), issues)
  checkCase(findFirst(parts, 'CASE'), mainboard, issues)
  const estimatedWatt = estimateWatt(parts, issues)
  const recommendedWatt = recommendWatt(estimatedWatt)
  checkPsu(findFirst(parts, 'PSU'), recommendedWatt, issues)
  checkStock(parts, issues)
  let total = 0
  for (const part of parts) {
    total += part.price * part.quantity
  }
  return { estimatedWatt: estimatedWatt, recommendedWatt: recommendedWatt, total: total, issues: issues }
}
