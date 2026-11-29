import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOrders } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Price from '../../components/Price'
import Pagination from '../../components/admin/Pagination'
import StatusBadge, { getStatusLabel } from '../../components/admin/StatusBadge'
import type { OrderPage } from '../../types/admin'
import { formatDateTime } from '../../utils/formatDate'

const PAGE_SIZE = 10
const STATUSES: string[] = ['PENDING', 'WAITING_STOCK', 'WAITING_ASSEMBLY', 'ASSEMBLING', 'READY', 'SHIPPING', 'DELIVERED', 'CANCELLED']

export default function AdminOrdersPage() {
  const [status, setStatus] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')
  const [filters, setFilters] = useState({ status: '', keyword: '', fromDate: '', toDate: '' })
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
    setFilters({ status: status, keyword: keyword.trim(), fromDate: fromDate, toDate: toDate })
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Đơn hàng</h1>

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
      {!loading && data !== null && data.items.length === 0 && <p className="text-muted">Không có đơn hàng nào.</p>}

      {data !== null && data.items.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã đơn</th>
                <th className="p-3">Ngày đặt</th>
                <th className="p-3">Người nhận</th>
                <th className="p-3 text-right">Tổng tiền</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thanh toán</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((order) => (
                <tr key={order.orderId} className="row-glow border-b border-line even:bg-soft/40">
                  <td className="p-3 font-mono">
                    <Link to={'/admin/orders/' + order.orderId} className="text-brand underline">
                      {order.orderCode}
                    </Link>
                  </td>
                  <td className="p-3">{formatDateTime(order.createdAt)}</td>
                  <td className="p-3">
                    {order.receiverName}
                    <br />
                    <span className="font-mono text-xs text-muted">{order.receiverPhone}</span>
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
