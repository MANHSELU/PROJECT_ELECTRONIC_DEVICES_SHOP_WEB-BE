import { useState } from 'react'
import type { TopProduct } from '../../types/admin'
import { formatPrice } from '../../utils/formatPrice'

function shortenName(name: string): string {
  if (name.length <= 48) {
    return name
  }
  return name.slice(0, 45) + '...'
}

export default function TopProductsChart({ data }: { data: TopProduct[] }) {
  const [hovered, setHovered] = useState<number>(-1)

  if (data.length === 0) {
    return <p className="py-8 text-center text-muted">Chưa bán được sản phẩm nào trong khoảng này.</p>
  }

  let maxSold = 1
  for (let i = 0; i < data.length; i++) {
    if (data[i].soldQuantity > maxSold) {
      maxSold = data[i].soldQuantity
    }
  }

  const width = 500
  const rowHeight = 44
  const barHeight = 14
  const valueSpace = 60
  const height = data.length * rowHeight

  const rows = []
  for (let i = 0; i < data.length; i++) {
    const item = data[i]
    const top = i * rowHeight
    const barWidth = Math.max((item.soldQuantity / maxSold) * (width - valueSpace), 2)
    let opacity = 0.8
    if (hovered === i) {
      opacity = 1
    }
    let rightText = item.soldQuantity + ' cái'
    if (hovered === i) {
      rightText = formatPrice(item.revenue)
    }
    rows.push(
      <g key={item.productId} onMouseEnter={() => setHovered(i)} onMouseLeave={() => setHovered(-1)}>
        <rect x={0} y={top} width={width} height={rowHeight} fill="transparent" />
        <text x={0} y={top + 14} fontSize="12" className="fill-ink">
          {(i + 1) + '. ' + shortenName(item.name)}
        </text>
        <rect x={0} y={top + 21} width={width - valueSpace} height={barHeight} className="fill-soft" />
        <rect
          x={0}
          y={top + 21}
          width={barWidth}
          height={barHeight}
          fill="url(#top-products-gradient)"
          opacity={opacity}
          style={{ transition: 'opacity 150ms ease' }}
        />
        <text x={width} y={top + 32} fontSize="11" textAnchor="end" className={hovered === i ? 'fill-heading font-mono' : 'fill-muted font-mono'}>
          {rightText}
        </text>
        <title>{item.name + ' (' + item.sku + '): ' + item.soldQuantity + ' cái, ' + formatPrice(item.revenue)}</title>
      </g>,
    )
  }

  return (
    <svg viewBox={'0 0 ' + width + ' ' + height} className="w-full" role="img" aria-label="Top sản phẩm bán chạy theo số lượng">
      <defs>
        <linearGradient id="top-products-gradient" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#22D3EE" />
          <stop offset="100%" stopColor="#8B5CF6" />
        </linearGradient>
      </defs>
      {rows}
    </svg>
  )
}
