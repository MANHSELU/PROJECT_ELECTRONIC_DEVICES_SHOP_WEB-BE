export const NEED_REFUND_SQL =
  "(status = 'CANCELLED' AND payment_status <> 'REFUNDED'" +
  " AND (payment_status = 'PAID' OR paid_amount > 0 OR (paid_amount IS NULL AND deposit_amount > 0)))"
