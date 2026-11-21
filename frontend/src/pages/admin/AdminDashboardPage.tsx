import { useEffect, useState } from 'react'
import { getDashboard } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Skeleton from '../../components/Skeleton'
import RevenueChart from '../../components/admin/RevenueChart'
import StatusBadge from '../../components/admin/StatusBadge'
import type { Dashboard } from '../../types/admin'
import { formatPrice } from '../../utils/formatPrice'

const RANGES: number[] = [7, 30, 90]
const STATUSES: string[] = ['PENDING', 'CONFIRMED', 'SHIPPING', 'DELIVERED', 'CANCELLED']

// Thẻ số liệu tổng quan
function KpiCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-white p-4">
      <p className="text-sm text-muted">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold text-navy">{value}</p>
    </div>
  )
}

export default function AdminDashboardPage() {
  const [days, setDays] = useState<number>(30)
  const [data, setData] = useState<Dashboard | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Tải lại số liệu mỗi khi đổi khoảng ngày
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
        <h1 className="text-2xl font-bold text-navy">Dashboard</h1>
        <div className="flex gap-2" role="group" aria-label="Khoảng thời gian">
          {RANGES.map((value) => (
            <Button
              key={value}
              type="button"
              aria-pressed={days === value}
              className={days === value ? '!bg-navy !text-white' : ''}
              onClick={() => setDays(value)}
            >
              {value} ngày
            </Button>
          ))}
        </div>
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      {loading && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
          <Skeleton className="h-20" />
        </div>
      )}

      {!loading && data !== null && (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            <KpiCard label="Tổng doanh thu" value={formatPrice(data.totals.totalRevenue)} />
            <KpiCard label="Tổng số đơn" value={String(data.totals.totalOrders)} />
            <KpiCard label="Tổng khách hàng" value={String(data.totals.totalCustomers)} />
            <KpiCard label={'Khách mới (' + days + ' ngày)'} value={String(data.totals.newCustomersInRange)} />
          </div>

          <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-navy">Doanh thu theo ngày</h2>
            <RevenueChart data={data.revenueByDay} />
          </section>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="mb-3 font-semibold text-navy">Đơn hàng theo trạng thái</h2>
              <ul className="space-y-2">
                {STATUSES.map((status) => (
                  <li key={status} className="flex items-center justify-between">
                    <StatusBadge value={status} />
                    <span className="font-mono">{data.ordersByStatus[status] || 0}</span>
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-lg border border-slate-200 bg-white p-4">
              <h2 className="mb-3 font-semibold text-navy">Sản phẩm sắp hết hàng</h2>
              {data.lowStockProducts.length === 0 && <p className="text-muted">Không có sản phẩm nào.</p>}
              {data.lowStockProducts.length > 0 && (
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-muted">
                      <th className="py-2">Sản phẩm</th>
                      <th className="py-2">SKU</th>
                      <th className="py-2 text-right">Tồn</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.lowStockProducts.map((item) => (
                      <tr key={item.productId} className="border-b border-slate-100">
                        <td className="py-2">{item.name}</td>
                        <td className="py-2 font-mono">{item.sku}</td>
                        <td className="py-2 text-right font-mono">{item.quantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </section>
          </div>

          <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
            <h2 className="mb-3 font-semibold text-navy">Sản phẩm bán chạy</h2>
            {data.topProducts.length === 0 && <p className="text-muted">Chưa có dữ liệu.</p>}
            {data.topProducts.length > 0 && (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-200 text-muted">
                      <th className="py-2">Sản phẩm</th>
                      <th className="py-2">SKU</th>
                      <th className="py-2 text-right">Đã bán</th>
                      <th className="py-2 text-right">Doanh thu</th>
                    </tr>
                  </thead>
                  <tbody>
                    {data.topProducts.map((item) => (
                      <tr key={item.productId} className="border-b border-slate-100">
                        <td className="py-2">{item.name}</td>
                        <td className="py-2 font-mono">{item.sku}</td>
                        <td className="py-2 text-right font-mono">{item.soldQuantity}</td>
                        <td className="py-2 text-right font-mono">{formatPrice(item.revenue)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  )
}
