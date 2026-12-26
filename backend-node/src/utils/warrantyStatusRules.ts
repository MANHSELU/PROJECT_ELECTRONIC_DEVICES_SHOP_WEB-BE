export type WarrantyStatus = 'RECEIVED' | 'CHECKING' | 'SENT_TO_VENDOR' | 'DONE' | 'RETURNED' | 'REJECTED'
export type WarrantyResolution = 'REPAIRED' | 'REPLACED_FROM_VENDOR' | 'REPLACED_FROM_STOCK' | 'REFUNDED'

export const WARRANTY_STATUSES: WarrantyStatus[] = ['RECEIVED', 'CHECKING', 'SENT_TO_VENDOR', 'DONE', 'RETURNED', 'REJECTED']
const RESOLUTIONS: WarrantyResolution[] = ['REPAIRED', 'REPLACED_FROM_VENDOR', 'REPLACED_FROM_STOCK', 'REFUNDED']

const NEXT_STATUSES: Record<WarrantyStatus, WarrantyStatus[]> = {
  RECEIVED: ['CHECKING', 'REJECTED'],
  CHECKING: ['SENT_TO_VENDOR', 'DONE', 'REJECTED'],
  SENT_TO_VENDOR: ['DONE'],
  DONE: ['RETURNED'],
  RETURNED: [],
  REJECTED: ['RETURNED'],
}

const TECHNICIAN_NEXT_STATUSES: Record<WarrantyStatus, WarrantyStatus[]> = {
  RECEIVED: ['CHECKING'],
  CHECKING: ['DONE', 'REJECTED'],
  SENT_TO_VENDOR: [],
  DONE: [],
  RETURNED: [],
  REJECTED: [],
}

export function canMoveWarranty(from: WarrantyStatus, to: WarrantyStatus): boolean {
  return NEXT_STATUSES[from].includes(to)
}

export function technicianCanMoveWarranty(from: WarrantyStatus, to: WarrantyStatus): boolean {
  return TECHNICIAN_NEXT_STATUSES[from].includes(to)
}

export function parseWarrantyStatus(text: string): WarrantyStatus | null {
  const name = text.trim().toUpperCase()
  return WARRANTY_STATUSES.find((status) => status === name) ?? null
}

export function parseWarrantyResolution(text: string | null): WarrantyResolution | null {
  if (text === null) {
    return null
  }
  const name = text.trim().toUpperCase()
  return RESOLUTIONS.find((resolution) => resolution === name) ?? null
}
