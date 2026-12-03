import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { getAdminOrders } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Price from '../../components/Price'
import Pagination from '../../components/admin/Pagination'
import StatusBadge, { getStatusLabel } from '../../components/admin/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import type { OrderPage, OrderSummary } from '../../types/admin'
import { formatDateTime } from '../../utils/formatDate'
import { sourceLabel } from '../../utils/orderLabels'
import { canDoSales } from '../../utils/roles'

const PAGE_SIZE = 10
const STATUSES: string[] = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED']

function readParam(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

export default function AdminOrdersPage() {
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const [searchParams] = useSearchParams()
  const startStatus = readParam(searchParams.get('status'))
  const startSource = readParam(searchParams.get('source'))
  const [status, setStatus] = useState<string>(startStatus)
  const [source, setSource] = useState<string>(startSource)
  const [keyword, setKeyword] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')
  const [filters, setFilters] = useState({ status: startStatus, source: startSource, keyword: '', fromDate: '', toDate: '' })
  const [page, setPage] = useState<number>(0)
  const [data, setData] = useState<OrderPage | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getAdminOrders(
          filters.status,
          filters.keyword,
          filters.fromDate,
          filters.toDate,
          page,
          PAGE_SIZE,
        )
        setData(result)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được đơn hàng')
      }
      setLoading(false)
    }
    load()
  }, [filters, page])

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    if (fromDate !== '' && toDate !== '' && fromDate > toDate) {
      setError('Ngày bắt đầu phải trước ngày kết thúc')
      return
    }
    setPage(0)
    setFilters({ status: status, source: source, keyword: keyword.trim(), fromDate: fromDate, toDate: toDate })
  }

  const visibleOrders: OrderSummary[] = []
  if (data !== null) {
    for (let i = 0; i < data.items.length; i++) {
      const order = data.items[i]
      let orderSource = 'WEB'
      if (order.source === 'STAFF') {
        orderSource = 'STAFF'
      }
      if (filters.source === '' || filters.source === orderSource) {
        visibleOrders.push(order)
      }
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Đơn hàng</h1>
        {canSell && (
          <Link to="/admin/orders/new" className="btn btn-primary">
            + Lên đơn tại quầy
          </Link>
        )}
      </div>

      <form onSubmit={handleFilter} className="mb-4 flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="order-status" className="mb-1 block text-sm font-semibold">
            Trạng thái
          </label>
          <select id="order-status" className="input-field" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Tất cả</option>
            {STATUSES.map((item) => (
              <option key={item} value={item}>
                {getStatusLabel(item)}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="order-source" className="mb-1 block text-sm font-semibold">
            Nguồn đơn
          </label>
          <select id="order-source" className="input-field" value={source} onChange={(e) => setSource(e.target.value)}>
            <option value="">Tất cả</option>
            <option value="WEB">Web</option>
            <option value="STAFF">Tại quầy</option>
          </select>
        </div>
        <div>
          <label htmlFor="order-keyword" className="mb-1 block text-sm font-semibold">
            Mã đơn / SĐT
          </label>
          <input id="order-keyword" className="input-field" value={keyword} onChange={(e) => setKeyword(e.target.value)} />
        </div>
        <div>
          <label htmlFor="order-from" className="mb-1 block text-sm font-semibold">
            Từ ngày
          </label>
          <input id="order-from" type="date" className="input-field" value={fromDate} onChange={(e) => setFromDate(e.target.value)} />
        </div>
        <div>
          <label htmlFor="order-to" className="mb-1 block text-sm font-semibold">
            Đến ngày
          </label>
          <input id="order-to" type="date" className="input-field" value={toDate} onChange={(e) => setToDate(e.target.value)} />
        </div>
        <Button type="submit">Lọc</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && data !== null && visibleOrders.length === 0 && <p className="text-muted">Không có đơn hàng nào.</p>}

      {visibleOrders.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã đơn</th>
                <th className="p-3">Ngày đặt</th>
                <th className="p-3">Nguồn</th>
                <th className="p-3">Khách hàng</th>
                <th className="p-3 text-right">Tổng tiền</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thanh toán</th>
              </tr>
            </thead>
            <tbody>
              {visibleOrders.map((order) => (
                <tr key={order.orderId} className="row-glow border-b border-line even:bg-soft/40">
                  <td className="p-3 font-mono">
                    <Link to={'/admin/orders/' + order.orderId} className="text-brand underline">
                      {order.orderCode}
                    </Link>
                  </td>
                  <td className="p-3">{formatDateTime(order.createdAt)}</td>
                  <td className="p-3">
                    <span className={order.source === 'STAFF' ? 'notch-sm border border-info bg-soft px-2 py-0.5 text-xs text-info' : 'notch-sm border border-line-strong bg-soft px-2 py-0.5 text-xs text-muted'}>
                      {sourceLabel(order.source)}
                    </span>
                    {order.needsAssembly && <p className="mt-1 text-xs text-accent">Cần lắp ráp</p>}
                  </td>
                  <td className="p-3">
                    {order.customerName ? order.customerName : order.receiverName}
                    <br />
                    <span className="font-mono text-xs text-muted">{order.customerPhone ? order.customerPhone : order.receiverPhone}</span>
                  </td>
                  <td className="p-3 text-right">
                    <Price value={order.totalPrice} />
                  </td>
                  <td className="p-3">
                    <StatusBadge value={order.status} />
                  </td>
                  <td className="p-3">
                    <StatusBadge value={order.paymentStatus} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data !== null && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  )
}
