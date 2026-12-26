import type { Row } from '../db.ts'

export type ReceiptMethod = 'CASH' | 'BANK_TRANSFER'

export interface ReceiptRequest {
  type?: 'DEPOSIT' | 'COLLECT' | 'REFUND' | null
  method?: ReceiptMethod | null
  amount?: number | null
  note?: string | null
}

export async function requireShiftForMethod(actor: Row, method: ReceiptMethod): Promise<Row | null> {
  throw new Error('Chưa viết')
}

export async function createReceipt(orderId: number, request: ReceiptRequest, actorEmail: string): Promise<any> {
  throw new Error('Chưa viết')
}

export async function collectRemaining(orderId: number, method: ReceiptMethod | null, note: string | null, actorEmail: string): Promise<void> {
  throw new Error('Chưa viết')
}

export async function hasReceipts(orderId: number): Promise<boolean> {
  throw new Error('Chưa viết')
}
