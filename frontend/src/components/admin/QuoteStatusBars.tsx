import { useState } from 'react'
import { getQuoteStatusLabel } from '../../api/quotes'

const QUOTE_STATUSES: string[] = ['DRAFT', 'SENT', 'ORDERED', 'EXPIRED', 'CANCELLED']

const QUOTE_COLORS: Record<string, string> = {
  DRAFT: 'rgb(var(--color-line-strong))',
  SENT: 'rgb(var(--color-info))',
  ORDERED: 'rgb(var(--color-success))',
  EXPIRED: 'rgb(var(--color-warning))',
  CANCELLED: 'rgb(var(--color-danger))',
}

export default function QuoteStatusBars({ data }: { data: Record<string, number> }) {
  const [hovered, setHovered] = useState<number>(-1)

  let total = 0
  let maxCount = 1
  for (let i = 0; i < QUOTE_STATUSES.length; i++) {
    const count = data[QUOTE_STATUSES[i]] || 0
    total = total + count
    if (count > maxCount) {
      maxCount = count
    }
  }

  if (total === 0) {
    return <p className="py-8 text-center text-muted">Chưa có báo giá trong khoảng này.</p>
  }

  const width = 300
  const height = 170
  const labelSpace = 22
  const valueSpace = 18
  const chartHeight = height - labelSpace
  const slot = width / QUOTE_STATUSES.length
  const barWidth = slot * 0.5

  const bars = []
  for (let i = 0; i < QUOTE_STATUSES.length; i++) {
    const status = QUOTE_STATUSES[i]
    const count = data[status] || 0
    const label = getQuoteStatusLabel(status)
    const barHeight = (count / maxCount) * (chartHeight - valueSpace)
    const x = i * slot + (slot - barWidth) / 2
    const y = chartHeight - barHeight
    let opacity = 0.85
    if (hovered >= 0 && hovered !== i) {
      opacity = 0.4
    }
    bars.push(
      <g key={status} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(-1)}>
        <rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
        <rect x={x} y={y} width={barWidth} height={barHeight} fill={QUOTE_COLORS[status]} opacity={opacity} style={{ transition: 'opacity 150ms ease' }} />
        <text x={x + barWidth / 2} y={y - 4} fontSize="12" fontWeight="bold" textAnchor="middle" className="fill-heading font-mono">
          {count}
        </text>
        <text x={i * slot + slot / 2} y={height - 6} fontSize="10" textAnchor="middle" className={hovered === i ? 'fill-heading' : 'fill-muted'}>
          {label}
        </text>
        <title>{label + ': ' + count + ' báo giá'}</title>
      </g>,
    )
  }

  return (
    <svg viewBox={'0 0 ' + width + ' ' + height} className="w-full" role="img" aria-label={'Báo giá theo trạng thái, tổng ' + total}>
      <line x1={0} y1={chartHeight} x2={width} y2={chartHeight} className="stroke-line-strong" />
      {bars}
    </svg>
  )
}
