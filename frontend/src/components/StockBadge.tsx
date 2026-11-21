import type { StockStatus } from '../types/product'

// Huy hiệu tồn kho: luôn có chữ, không chỉ dùng màu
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
    <span className={'inline-block rounded px-2 py-0.5 text-xs font-semibold text-on-fill ' + colorClass}>
      {text}
    </span>
  )
}
