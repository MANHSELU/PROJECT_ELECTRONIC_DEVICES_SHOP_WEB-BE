import type { OverviewPeriod } from '../types/overview'

export interface PeriodOption {
  value: OverviewPeriod
  label: string
}

export const PERIOD_OPTIONS: PeriodOption[] = [
  { value: '7d', label: '7 ngày' },
  { value: '30d', label: '30 ngày' },
  { value: 'this_month', label: 'Tháng này' },
  { value: 'last_month', label: 'Tháng trước' },
  { value: '1y', label: '1 năm' },
  { value: '5y', label: '5 năm' },
]

export function getChangePercent(current: number, previous: number): number | null {
  if (previous === 0) {
    return null
  }
  const change = ((current - previous) / previous) * 100
  return Math.round(change * 10) / 10
}

export function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10
  return rounded.toLocaleString('vi-VN') + '%'
}

export function getDaysLeftText(validUntil: string | null): string {
  if (validUntil === null) {
    return 'Không có hạn'
  }
  const end = new Date(validUntil)
  if (isNaN(end.getTime())) {
    return ''
  }
  const millisLeft = end.getTime() - Date.now()
  const daysLeft = Math.floor(millisLeft / (24 * 60 * 60 * 1000))
  if (daysLeft <= 0) {
    return 'Hết hạn hôm nay'
  }
  return 'Còn ' + daysLeft + ' ngày'
}
