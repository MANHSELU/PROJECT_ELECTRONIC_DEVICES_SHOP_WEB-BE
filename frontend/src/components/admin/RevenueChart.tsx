import { formatPrice } from '../../utils/formatPrice'
import type { RevenueByDay } from '../../types/admin'

// Biểu đồ cột doanh thu theo ngày, vẽ bằng SVG thuần (không dùng thư viện)
export default function RevenueChart({ data }: { data: RevenueByDay[] }) {
  if (data.length === 0) {
    return <p className="text-muted">Chưa có doanh thu trong khoảng này.</p>
  }

  const width = 700
  const height = 220
  const paddingLeft = 8
  const paddingBottom = 24
  const chartHeight = height - paddingBottom

  // Tìm doanh thu lớn nhất để quy đổi chiều cao cột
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
    const barHeight = (item.revenue / maxRevenue) * (chartHeight - 10)
    const x = paddingLeft + i * slot + (slot - barWidth) / 2
    const y = chartHeight - barHeight
    bars.push(
      <rect key={item.date} x={x} y={y} width={barWidth} height={barHeight} className="fill-heading">
        <title>{item.date + ': ' + formatPrice(item.revenue) + ' (' + item.orderCount + ' đơn)'}</title>
      </rect>,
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
        <line x1={paddingLeft} y1={chartHeight} x2={width} y2={chartHeight} className="stroke-line-strong" />
        {bars}
        <text x={paddingLeft} y={height - 6} fontSize="11" className="fill-muted">
          {firstDate}
        </text>
        <text x={width} y={height - 6} fontSize="11" className="fill-muted" textAnchor="end">
          {lastDate}
        </text>
      </svg>
      <p className="font-mono text-xs text-muted">Cột cao nhất: {formatPrice(maxRevenue)}</p>
    </div>
  )
}
