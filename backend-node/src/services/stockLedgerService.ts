export type MovementType = 'RECEIPT' | 'SALE' | 'ORDER_CANCEL_RETURN' | 'DEFECT' | 'ADJUSTMENT' | 'RECEIPT_CANCEL' | 'WARRANTY_REPLACE'

export async function increase(productId: number, quantity: number, type: MovementType, refType: string, refId: number, actorEmail: string | null, reason: string | null): Promise<void> {
  throw new Error('Chưa viết')
}

export async function decrease(productId: number, quantity: number, type: MovementType, refType: string, refId: number, actorEmail: string | null, reason: string | null): Promise<boolean> {
  throw new Error('Chưa viết')
}
