import type { StockStatus } from '../types/product'

export default function StockBadge({ status }: { status: StockStatus }) {
  let text = 'Còn hàng'
  let colorClass = 'bg-success'
  if (status === 'LOW_STOCK') {
    text = 'Sắp hết'
    colorClass = 'bg-warning'
  }
  if (status === 'OUT_OF_STOCK') {
    text = 'Hết hàng'
    colorClass = 'bg-danger'
  }
  return (
    <span
      className={
        'notch-sm inline-block px-2 py-0.5 font-display text-xs font-semibold uppercase tracking-wide text-on-fill ' +
        colorClass
      }
    >
      {text}
    </span>
  )
}
