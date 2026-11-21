import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getMyOrders } from '../api/orders'
import Alert from '../components/Alert'
import Pagination from '../components/Pagination'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import type { OrderPage } from '../types/order'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { formatDateTime, statusLabel } from '../utils/orderLabels'

const PAGE_SIZE = 10

export default function OrdersPage() {
  const redirectOn401 = useRedirectOn401()
  const [page, setPage] = useState<number>(0)
  const [result, setResult] = useState<OrderPage | null>(null)
  const [error, setError] = useState<string>('')

  // Tải danh sách đơn hàng mỗi khi đổi trang
  useEffect(() => {
    setResult(null)
    getMyOrders(page, PAGE_SIZE)
      .then((data) => setResult(data))
      .catch((err) => {
        if (!redirectOn401(err)) {
          setError(getErrorText(err))
        }
      })
  }, [page])

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold text-heading">Đơn hàng của tôi</h1>
      {error !== '' && <Alert type="error" text={error} />}

      {result === null && error === '' && (
        <div className="space-y-3">
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
          <Skeleton className="h-16" />
        </div>
      )}

      {result !== null && result.items.length === 0 && <p className="text-muted">Bạn chưa có đơn hàng nào.</p>}

      {result !== null && (
        <ul className="space-y-3">
          {result.items.map((order) => (
            <li key={order.orderId}>
              <Link
                to={'/orders/' + order.orderId}
                className="product-card flex flex-wrap items-center justify-between gap-2 p-3"
              >
                <div>
                  <p className="font-mono font-semibold">{order.orderCode}</p>
                  <p className="font-mono text-xs text-muted">{formatDateTime(order.createdAt)}</p>
                </div>
                <span className="text-sm font-semibold">{statusLabel(order.status)}</span>
                <Price value={order.totalPrice} className="text-heading" />
              </Link>
            </li>
          ))}
        </ul>
      )}

      {result !== null && <Pagination page={page} totalPages={result.totalPages} onChange={setPage} />}
    </div>
  )
}
