import { useEffect, useState } from 'react'
import { getDashboard } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import { useCountUp } from '../../hooks/useCountUp'
import Skeleton from '../../components/Skeleton'
import RevenueChart from '../../components/admin/RevenueChart'
import OrderStatusDonut from '../../components/admin/OrderStatusDonut'
import TopProductsChart from '../../components/admin/TopProductsChart'
import type { Dashboard } from '../../types/admin'
import { formatPrice } from '../../utils/formatPrice'

const RANGES: number[] = [7, 30, 90, 365, 1825]

interface KpiCardProps {
  label: string
  value: number
  isPrice: boolean
}

function KpiCard({ label, value, isPrice }: KpiCardProps) {
  const counted = useCountUp(value, true)
  let text = String(counted)
  if (isPrice) {
    text = formatPrice(counted)
  }
  return (
    <div className="gradient-card">
      <div className="p-4">
        <p className="text-sm text-muted">{label}</p>
        <p className="mt-1 font-mono text-xl font-bold text-heading">{text}</p>
      </div>
    </div>
  )
}

function getRangeLabel(days: number): string {
  if (days === 1825) {
    return '5 năm'
  }
  return days + ' ngày'
}

export default function AdminDashboardPage() {
  const [days, setDays] = useState<number>(1825)
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      setError('')
      try {
        const result = await getDashboard(days)
        setData(result)
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được dashboard')
      }
      setLoading(false)
    }
    load()
  }, [days])

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Thống kê cửa hàng</h1>
        <div className="flex gap-2" role="group" aria-label="Khoảng thời gian">
          {RANGES.map((value) => (
            <Button
              key={value}
              type="button"
              aria-pressed={days === value}
              className={days === value ? '!bg-accent !text-on-fill' : ''}
              onClick={() => setDays(value)}
            >
              {getRangeLabel(value)}
            </Button>
          ))}
        </div>
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
          <Skeleton className="h-24" />
        </div>
      )}

      {!loading && data !== null && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Tổng doanh thu" value={data.totals.totalRevenue} isPrice={true} />
            <KpiCard label="Tổng số đơn" value={data.totals.totalOrders} isPrice={false} />
            <KpiCard label="Tổng khách hàng" value={data.totals.totalCustomers} isPrice={false} />
            <KpiCard label={'Khách mới (' + getRangeLabel(days) + ')'} value={data.totals.newCustomersInRange} isPrice={false} />
          </div>

          <section className="mt-6 notch border border-line bg-card p-4">
            <RevenueChart data={data.revenueByDay} />
          </section>

          <section className="mt-6 notch border border-line bg-card p-4">
            <div className="grid gap-8 lg:grid-cols-2">
              <div className="flex flex-col">
                <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Đơn hàng theo trạng thái</h2>
                <OrderStatusDonut data={data.ordersByStatus} stacked={true} />
              </div>
              <div className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Sản phẩm bán chạy</h2>
                <TopProductsChart data={data.topProducts} />
              </div>
            </div>
          </section>

          <section className="mt-6 notch border border-line bg-card p-4">
            <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Sản phẩm sắp hết hàng</h2>
            {data.lowStockProducts.length === 0 && <p className="text-muted">Không có sản phẩm nào.</p>}
            {data.lowStockProducts.length > 0 && (
              <table className="w-full text-left text-sm">
                <thead className="sticky top-0 z-10 bg-soft">
                  <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                    <th className="px-2 py-2">Sản phẩm</th>
                    <th className="px-2 py-2">SKU</th>
                    <th className="px-2 py-2 text-right">Tồn</th>
                  </tr>
                </thead>
                <tbody>
                  {data.lowStockProducts.map((item) => (
                    <tr key={item.productId} className="row-glow border-b border-line even:bg-soft/40">
                      <td className="px-2 py-2 text-heading">{item.name}</td>
                      <td className="px-2 py-2 font-mono">{item.sku}</td>
                      <td className="px-2 py-2 text-right font-mono">{item.quantity}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </section>
        </>
      )}
    </div>
  )
}
