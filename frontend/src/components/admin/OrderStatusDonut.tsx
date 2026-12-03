import { useState } from 'react'
import type { OrderStatus } from '../../types/order'
import { statusLabel } from '../../utils/orderLabels'
import { formatPercent } from '../../utils/overview'

interface DonutSlice {
  status: string
  label: string
  count: number
  color: string
}

const STATUS_COLORS: Record<string, string> = {
  PENDING: '--color-warning',
  WAITING_STOCK: '--color-hot',
  WAITING_ASSEMBLY: '--color-brand-2',
  ASSEMBLING: '--color-info',
  READY: '--color-accent',
  SHIPPING: '--color-line-strong',
  DELIVERED: '--color-success',
  CANCELLED: '--color-danger',
}

const STATUS_ORDER: string[] = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED']

function buildSlices(data: Record<string, number>): DonutSlice[] {
  const slices: DonutSlice[] = []
  for (let i = 0; i < STATUS_ORDER.length; i++) {
    const status = STATUS_ORDER[i]
    const count = data[status] || 0
    if (count > 0) {
      const color = 'rgb(var(' + STATUS_COLORS[status] + '))'
      slices.push({ status: status, label: statusLabel(status as OrderStatus), count: count, color: color })
    }
  }
  return slices
}

interface OrderStatusDonutProps {
  data: Record<string, number>
  stacked?: boolean
}

export default function OrderStatusDonut({ data, stacked = false }: OrderStatusDonutProps) {
  const [hovered, setHovered] = useState<number>(-1)
  const slices = buildSlices(data)

  let total = 0
  for (let i = 0; i < slices.length; i++) {
    total = total + slices[i].count
  }

  if (total === 0) {
    return <p className="py-8 text-center text-muted">Chưa có đơn hàng trong khoảng này.</p>
  }

  const size = 180
  const center = size / 2
  const radius = 64
  let strokeWidth = 26
  if (stacked) {
    strokeWidth = 14
  }
  const circumference = 2 * Math.PI * radius

  const arcs = []
  let offset = 0
  for (let i = 0; i < slices.length; i++) {
    const slice = slices[i]
    const length = (slice.count / total) * circumference
    let width = strokeWidth
    let opacity = 0.9
    if (hovered === i) {
      width = strokeWidth + 6
      opacity = 1
    }
    if (hovered >= 0 && hovered !== i) {
      opacity = 0.4
    }
    arcs.push(
      <circle
        key={slice.status}
        cx={center}
        cy={center}
        r={radius}
        fill="none"
        stroke={slice.color}
        strokeWidth={width}
        strokeDasharray={length + ' ' + (circumference - length)}
        strokeDashoffset={-offset}
        opacity={opacity}
        transform={'rotate(-90 ' + center + ' ' + center + ')'}
        style={{ transition: 'opacity 150ms ease, stroke-width 150ms ease' }}
        onMouseEnter={() => setHovered(i)}
        onMouseLeave={() => setHovered(-1)}
      >
        <title>{slice.label + ': ' + slice.count + ' đơn'}</title>
      </circle>,
    )
    offset = offset + length
  }

  let centerTitle = String(total)
  let centerSubtitle = 'đơn hàng'
  if (hovered >= 0) {
    const slice = slices[hovered]
    centerTitle = String(slice.count)
    centerSubtitle = slice.label + ' · ' + formatPercent((slice.count / total) * 100)
  }

  let boxClass = 'flex flex-col items-center gap-4 sm:flex-row sm:items-start'
  let chartClass = 'h-48 w-48 shrink-0'
  if (stacked) {
    boxClass = 'flex flex-1 flex-col items-center justify-center gap-6'
    chartClass = 'h-56 w-56 shrink-0'
  }

  return (
    <div className={boxClass}>
      <svg viewBox={'0 0 ' + size + ' ' + size} className={chartClass} role="img" aria-label={'Đơn hàng theo trạng thái, tổng ' + total + ' đơn'}>
        {arcs}
        <text x={center} y={center - 2} textAnchor="middle" fontSize={stacked ? 22 : 26} fontWeight="bold" className="fill-heading font-mono">
          {centerTitle}
        </text>
        <text x={center} y={center + 18} textAnchor="middle" fontSize="10" className="fill-muted">
          {centerSubtitle}
        </text>
      </svg>
      <ul className={stacked ? 'w-full max-w-xs space-y-1 text-sm' : 'w-full space-y-1 text-sm'}>
        {slices.map((slice, index) => (
          <li
            key={slice.status}
            className={hovered === index ? 'flex items-center justify-between gap-2 bg-soft px-2 py-1' : 'flex items-center justify-between gap-2 px-2 py-1'}
            onMouseEnter={() => setHovered(index)}
            onMouseLeave={() => setHovered(-1)}
          >
            <span className="flex items-center gap-2 text-ink">
              <span className="inline-block h-3 w-3 shrink-0" style={{ backgroundColor: slice.color }} aria-hidden="true" />
              {slice.label}
            </span>
            <span className="font-mono text-heading">{slice.count}</span>
          </li>
        ))}
      </ul>
    </div>
  )
}
