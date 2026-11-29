interface BadgeInfo {
  label: string
  colorClass: string
}

function getBadgeInfo(value: string): BadgeInfo {
  if (value === 'PENDING') {
    return { label: 'Chờ xác nhận', colorClass: 'border-warning text-warning' }
  }
  if (value === 'WAITING_STOCK') {
    return { label: 'Chờ hàng về', colorClass: 'border-warning text-warning' }
  }
  if (value === 'WAITING_ASSEMBLY') {
    return { label: 'Chờ lắp ráp', colorClass: 'border-warning text-warning' }
  }
  if (value === 'ASSEMBLING') {
    return { label: 'Đang lắp ráp', colorClass: 'border-info text-info' }
  }
  if (value === 'READY') {
    return { label: 'Sẵn sàng giao', colorClass: 'border-info text-info' }
  }
  if (value === 'SHIPPING') {
    return { label: 'Đang giao', colorClass: 'border-info text-info' }
  }
  if (value === 'DELIVERED') {
    return { label: 'Đã giao', colorClass: 'border-success text-success' }
  }
  if (value === 'CANCELLED') {
    return { label: 'Đã hủy', colorClass: 'border-danger text-danger' }
  }
  if (value === 'UNPAID') {
    return { label: 'Chưa thanh toán', colorClass: 'border-warning text-warning' }
  }
  if (value === 'PAID') {
    return { label: 'Đã thanh toán', colorClass: 'border-success text-success' }
  }
  if (value === 'FAILED') {
    return { label: 'Thanh toán lỗi', colorClass: 'border-danger text-danger' }
  }
  if (value === 'REFUNDED') {
    return { label: 'Đã hoàn tiền', colorClass: 'border-line-strong text-muted' }
  }
  if (value === 'ACTIVE') {
    return { label: 'Hoạt động', colorClass: 'border-success text-success' }
  }
  if (value === 'BANNED') {
    return { label: 'Bị khóa', colorClass: 'border-danger text-danger' }
  }
  return { label: value, colorClass: 'border-line-strong text-muted' }
}

export function getStatusLabel(value: string): string {
  return getBadgeInfo(value).label
}

export default function StatusBadge({ value }: { value: string }) {
  const info = getBadgeInfo(value)
  return (
    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + info.colorClass}>
      {info.label}
    </span>
  )
}
