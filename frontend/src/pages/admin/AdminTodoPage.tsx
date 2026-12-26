import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getOverview } from '../../api/overview'
import { getTodoCounts } from '../../api/todo'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Skeleton from '../../components/Skeleton'
import CustomerFollowUpsSection from '../../components/admin/CustomerFollowUpsSection'
import OrderStatusDonut from '../../components/admin/OrderStatusDonut'
import OverviewKpiCard from '../../components/admin/OverviewKpiCard'
import QuoteStatusBars from '../../components/admin/QuoteStatusBars'
import RevenueChart from '../../components/admin/RevenueChart'
import TopProductsChart from '../../components/admin/TopProductsChart'
import { useAuth } from '../../context/AuthContext'
import type { OverviewPeriod, SaleOverview, StaffOption } from '../../types/overview'
import type { TodoCounts } from '../../types/todo'
import { getErrorText } from '../../utils/errors'
import { formatDay } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { PERIOD_OPTIONS, formatPercent, getDaysLeftText } from '../../utils/overview'

interface TodoCard {
  title: string
  description: string
  count: number
  to: string
}

const SECTION_CLASS = 'notch border border-line bg-card p-4'
const SECTION_TITLE_CLASS = 'mb-3 font-display font-semibold uppercase tracking-wide text-heading'

function buildTodoCards(counts: TodoCounts): TodoCard[] {
  const cards: TodoCard[] = []
  cards.push({ title: 'Đơn web chờ xác nhận', description: 'Gọi khách và xác nhận đơn', count: counts.webOrdersPending, to: '/admin/orders?status=PENDING&source=WEB' })
  cards.push({ title: 'Đơn chờ hàng về', description: 'Theo dõi hàng đặt nhà cung cấp', count: counts.ordersWaitingStock, to: '/admin/orders?status=WAITING_STOCK' })
  cards.push({ title: 'Việc đặt hàng NCC chưa xong', description: 'Hỏi giá, đặt hàng, nhập kho khi về', count: counts.procurementsOpen, to: '/admin/procurements' })
  cards.push({ title: 'Đơn sẵn sàng giao', description: 'Giao hàng hoặc báo khách đến nhận', count: counts.ordersReady, to: '/admin/orders?status=READY' })
  cards.push({ title: 'Máy đang chờ / đang lắp', description: 'Xem hàng chờ lắp ráp', count: counts.assemblyQueue, to: '/admin/assembly' })
  cards.push({ title: 'Đơn hủy cần hoàn tiền', description: 'Trả lại tiền đã thu của khách', count: counts.ordersNeedRefund, to: '/admin/orders?status=NEED_REFUND' })
  return cards
}

function getScopeText(data: SaleOverview, isAdmin: boolean): string {
  if (data.allStaff) {
    return 'Toàn cửa hàng (tất cả nhân viên)'
  }
  if (!isAdmin) {
    return 'Số liệu của tôi'
  }
  return 'Nhân viên: ' + data.staffName
}

export default function AdminTodoPage() {
  const { user } = useAuth()
  const isAdmin = user !== null && user.role === 'ADMIN'

  const [counts, setCounts] = useState<TodoCounts | null>(null)
  const [todoError, setTodoError] = useState<string>('')
  const [period, setPeriod] = useState<OverviewPeriod>('5y')
  const [staffId, setStaffId] = useState<number | null>(null)
  const [overview, setOverview] = useState<SaleOverview | null>(null)
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadTodo() {
      try {
        const data = await getTodoCounts()
        setCounts(data)
        setTodoError('')
      } catch (err) {
        setTodoError(getErrorText(err))
      }
    }
    loadTodo()
  }, [])

  useEffect(() => {
    async function loadOverview() {
      setLoading(true)
      setError('')
      try {
        const data = await getOverview(period, staffId)
        setOverview(data)
        if (data.staffOptions.length > 0) {
          setStaffOptions(data.staffOptions)
        }
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadOverview()
  }, [period, staffId])

  function handleStaffChange(value: string) {
    if (value === '') {
      setStaffId(null)
    } else {
      setStaffId(Number(value))
    }
  }

  let cards: TodoCard[] = []
  if (counts !== null) {
    cards = buildTodoCards(counts)
  }

  let revenueLabel = 'Doanh thu'
  if (!isAdmin) {
    revenueLabel = 'Doanh thu của tôi'
  }

  let staffValue = ''
  if (staffId !== null) {
    staffValue = String(staffId)
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Tổng quan</h1>

      <section aria-labelledby="todo-heading">
        <h2 id="todo-heading" className={SECTION_TITLE_CLASS}>Việc cần làm</h2>
        {todoError !== '' && <Alert type="error" text={todoError} />}
        {counts === null && todoError === '' && <p className="text-muted">Đang tải...</p>}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {cards.map((card) => (
            <Link key={card.title} to={card.to} className="notch block border border-line bg-card p-5 transition-colors hover:border-cyan-400/60">
              <p className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{card.title}</p>
              <p className={card.count > 0 ? 'mt-2 font-mono text-4xl font-bold text-brand' : 'mt-2 font-mono text-4xl font-bold text-muted'}>{card.count}</p>
              <p className="mt-2 text-sm text-muted">{card.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section aria-labelledby="kpi-heading" className="mt-8">
        <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
          <div>
            <h2 id="kpi-heading" className="font-display font-semibold uppercase tracking-wide text-heading">Kết quả bán hàng</h2>
            {overview !== null && (
              <p className="text-sm text-muted">
                {getScopeText(overview, isAdmin)} · {formatDay(overview.fromDate)} - {formatDay(overview.toDate)}
              </p>
            )}
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {isAdmin && (
              <div>
                <label htmlFor="overview-staff" className="sr-only">Nhân viên</label>
                <select id="overview-staff" className="input-field" value={staffValue} onChange={(event) => handleStaffChange(event.target.value)}>
                  <option value="">Tất cả nhân viên</option>
                  {staffOptions.map((staff) => (
                    <option key={staff.id} value={staff.id}>
                      {staff.name} ({staff.role})
                    </option>
                  ))}
                </select>
              </div>
            )}
            <div className="flex flex-wrap gap-2" role="group" aria-label="Khoảng thời gian">
              {PERIOD_OPTIONS.map((option) => (
                <Button
                  key={option.value}
                  type="button"
                  aria-pressed={period === option.value}
                  className={period === option.value ? '!bg-accent !text-on-fill' : ''}
                  onClick={() => setPeriod(option.value)}
                >
                  {option.label}
                </Button>
              ))}
            </div>
          </div>
        </div>

        {error !== '' && <Alert type="error" text={error} />}

        {loading && overview === null && (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
            <Skeleton className="h-28" />
          </div>
        )}

        {overview !== null && (
          <div className={loading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <OverviewKpiCard label={revenueLabel} valueText={formatPrice(overview.kpis.revenue)} current={overview.kpis.revenue} previous={overview.previousKpis.revenue} isRate={false} />
              <OverviewKpiCard label="Số đơn đã lên" valueText={String(overview.kpis.ordersCreated)} current={overview.kpis.ordersCreated} previous={overview.previousKpis.ordersCreated} isRate={false} />
              <OverviewKpiCard label="Đơn đã giao" valueText={String(overview.kpis.ordersDelivered)} current={overview.kpis.ordersDelivered} previous={overview.previousKpis.ordersDelivered} isRate={false} />
              <OverviewKpiCard label="Báo giá đã gửi" valueText={String(overview.kpis.quotesSent)} current={overview.kpis.quotesSent} previous={overview.previousKpis.quotesSent} isRate={false} />
              <OverviewKpiCard
                label="Tỉ lệ chốt báo giá"
                valueText={formatPercent(overview.kpis.conversionRate) + ' (' + overview.kpis.quotesOrdered + '/' + overview.kpis.quotesSent + ')'}
                current={overview.kpis.conversionRate}
                previous={overview.previousKpis.conversionRate}
                isRate={true}
              />
              <OverviewKpiCard label="Giá trị đơn trung bình" valueText={formatPrice(overview.kpis.averageOrderValue)} current={overview.kpis.averageOrderValue} previous={overview.previousKpis.averageOrderValue} isRate={false} />
            </div>
            <p className="mt-2 text-xs text-muted">
              Kỳ trước: {formatDay(overview.previousFromDate)} - {formatDay(overview.previousToDate)}. Doanh thu tính đơn đã thanh toán, hoặc đơn COD/tiền mặt đã giao.
            </p>

            <section className={SECTION_CLASS + ' mt-6'}>
              <RevenueChart data={overview.revenueByDay} hideWhenEmpty={true} />
            </section>

            <section className={SECTION_CLASS + ' mt-6'}>
              <div className="grid gap-8 lg:grid-cols-2">
                <div className="flex flex-col">
                  <h2 className={SECTION_TITLE_CLASS}>Đơn hàng theo trạng thái</h2>
                  <OrderStatusDonut data={overview.ordersByStatus} stacked={true} />
                </div>
                <div className="border-t border-line pt-6 lg:border-l lg:border-t-0 lg:pl-8 lg:pt-0">
                  <h2 className={SECTION_TITLE_CLASS}>Top 5 sản phẩm bán chạy</h2>
                  <TopProductsChart data={overview.topProducts} />
                </div>
              </div>
            </section>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <section className={SECTION_CLASS}>
                <h2 className={SECTION_TITLE_CLASS}>Báo giá theo trạng thái</h2>
                <QuoteStatusBars data={overview.quotesByStatus} />
              </section>
              <section className={SECTION_CLASS + ' lg:col-span-2'}>
                <h2 className={SECTION_TITLE_CLASS}>Báo giá cần theo dõi</h2>
                {overview.followUpQuotes.length === 0 && (
                  <p className="py-8 text-center text-muted">Không có báo giá đã gửi nào đang chờ khách chốt.</p>
                )}
                {overview.followUpQuotes.length > 0 && (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-sm">
                      <thead>
                        <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                          <th className="px-2 py-2">Mã</th>
                          <th className="px-2 py-2">Khách hàng</th>
                          {isAdmin && <th className="px-2 py-2">Người lập</th>}
                          <th className="px-2 py-2 text-right">Giá trị</th>
                          <th className="px-2 py-2">Hạn</th>
                        </tr>
                      </thead>
                      <tbody>
                        {overview.followUpQuotes.map((quote) => (
                          <tr key={quote.id} className="row-glow border-b border-line even:bg-soft/40">
                            <td className="px-2 py-2">
                              <Link to={'/admin/quotes/' + quote.id} className="font-mono text-brand underline">
                                {quote.quoteCode}
                              </Link>
                            </td>
                            <td className="px-2 py-2 text-heading">
                              {quote.customerName}
                              {quote.customerPhone !== null && <span className="block text-xs text-muted">{quote.customerPhone}</span>}
                            </td>
                            {isAdmin && <td className="px-2 py-2 text-ink">{quote.createdByName}</td>}
                            <td className="px-2 py-2 text-right font-mono">{formatPrice(quote.subtotal)}</td>
                            <td className="px-2 py-2">
                              <span className="block">{formatDay(quote.validUntil)}</span>
                              <span className="block text-xs text-warning">{getDaysLeftText(quote.validUntil)}</span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </section>
            </div>
          </div>
        )}
      </section>

      <CustomerFollowUpsSection />
    </div>
  )
}
