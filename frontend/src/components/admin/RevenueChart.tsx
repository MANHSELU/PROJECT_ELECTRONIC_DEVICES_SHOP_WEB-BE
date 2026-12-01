import { useState } from 'react'
import { formatPrice } from '../../utils/formatPrice'
import type { RevenueByDay } from '../../types/admin'

interface RevenueChartProps {
  data: RevenueByDay[]
  hideWhenEmpty?: boolean
}

function hasAnyRevenue(data: RevenueByDay[]): boolean {
  for (let i = 0; i < data.length; i++) {
    if (data[i].revenue > 0) {
      return true
    }
  }
  return false
}

export default function RevenueChart({ data, hideWhenEmpty = false }: RevenueChartProps) {
  const [hovered, setHovered] = useState<number>(-1)

  if (data.length === 0 || (hideWhenEmpty && !hasAnyRevenue(data))) {
    return <p className="py-8 text-center text-muted">Chưa có doanh thu trong khoảng này.</p>
  }

  const width = 700
  const height = 220
  const paddingLeft = 8
  const paddingBottom = 24
  const paddingTop = 28
  const chartHeight = height - paddingBottom

  let maxRevenue = 1
  for (let i = 0; i < data.length; i++) {
    if (data[i].revenue > maxRevenue) {
      maxRevenue = data[i].revenue
    }
  }

  const slot = (width - paddingLeft) / data.length
  const barWidth = Math.max(slot * 0.7, 1)

  const bars = []
  for (let i = 0; i < data.length; i++) {
    const item = data[i]
    const barHeight = (item.revenue / maxRevenue) * (chartHeight - paddingTop)
    const x = paddingLeft + i * slot + (slot - barWidth) / 2
    const y = chartHeight - barHeight
    let barOpacity = 0.75
    let barFilter = 'none'
    if (hovered === i) {
      barOpacity = 1
      barFilter = 'drop-shadow(0 0 6px rgb(var(--color-glow)))'
    }
    bars.push(
      <rect
        key={item.date}
        x={x}
        y={y}
        width={barWidth}
        height={barHeight}
        fill="url(#revenue-gradient)"
        opacity={barOpacity}
        style={{ filter: barFilter, transition: 'opacity 150ms ease' }}
        onMouseEnter={() => setHovered(i)}
        onMouseLeave={() => setHovered(-1)}
      >
        <title>{item.date + ': ' + formatPrice(item.revenue) + ' (' + item.orderCount + ' đơn)'}</title>
      </rect>,
    )
  }

  let tooltip = null
  if (hovered >= 0) {
    const item = data[hovered]
    const centerX = paddingLeft + hovered * slot + slot / 2
    const boxWidth = 150
    let boxX = centerX - boxWidth / 2
    if (boxX < 0) {
      boxX = 0
    }
    if (boxX + boxWidth > width) {
      boxX = width - boxWidth
    }
    tooltip = (
      <g pointerEvents="none">
        <rect x={boxX} y={0} width={boxWidth} height={36} className="fill-soft stroke-brand" />
        <text x={boxX + boxWidth / 2} y={14} fontSize="11" textAnchor="middle" className="fill-muted">
          {item.date}
        </text>
        <text x={boxX + boxWidth / 2} y={29} fontSize="12" fontWeight="bold" textAnchor="middle" className="fill-heading">
          {formatPrice(item.revenue)}
        </text>
      </g>
    )
  }

  const firstDate = data[0].date
  const lastDate = data[data.length - 1].date

  return (
    <div>
      <svg
        viewBox={'0 0 ' + width + ' ' + height}
        className="w-full"
        role="img"
        aria-label={'Biểu đồ doanh thu từ ' + firstDate + ' đến ' + lastDate}
      >
        <defs>
          <linearGradient id="revenue-gradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#22D3EE" />
            <stop offset="100%" stopColor="#8B5CF6" />
          </linearGradient>
        </defs>
        <line x1={paddingLeft} y1={chartHeight} x2={width} y2={chartHeight} className="stroke-line-strong" />
        {bars}
        <text x={paddingLeft} y={height - 6} fontSize="11" className="fill-muted">
          {firstDate}
        </text>
        <text x={width} y={height - 6} fontSize="11" className="fill-muted" textAnchor="end">
          {lastDate}
        </text>
        {tooltip}
      </svg>
      <p className="font-mono text-xs text-muted">Cột cao nhất: {formatPrice(maxRevenue)}</p>
    </div>
  )
}
