import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminOrder, updateOrderPayment, updateOrderStatus } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Price from '../../components/Price'
import StatusBadge, { getStatusLabel } from '../../components/admin/StatusBadge'
import { useToast } from '../../context/ToastContext'
import type { OrderDetail, OrderStatus } from '../../types/admin'
import { formatDateTime } from '../../utils/formatDate'

function getPaymentMethodText(method: string): string {
  if (method === 'COD') {
    return 'Thanh toán khi nhận hàng (COD)'
  }
  if (method === 'BANK_TRANSFER') {
    return 'Chuyển khoản ngân hàng'
  }
  if (method === 'VNPAY') {
    return 'VNPay'
  }
  return method
}

// Các trạng thái tiếp theo hợp lệ: PENDING -> CONFIRMED -> SHIPPING -> DELIVERED, hủy từ PENDING/CONFIRMED
function getNextStatuses(status: OrderStatus): OrderStatus[] {
  if (status === 'PENDING') {
    return ['CONFIRMED', 'CANCELLED']
  }
  if (status === 'CONFIRMED') {
    return ['SHIPPING', 'CANCELLED']
  }
  if (status === 'SHIPPING') {
    return ['DELIVERED']
  }
  return []
}

export default function AdminOrderDetailPage() {
  const params = useParams()
  const orderId = Number(params.id)
  const { showToast } = useToast()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [working, setWorking] = useState<boolean>(false)

  // Ô nhập khi đổi trạng thái
  const [trackingCode, setTrackingCode] = useState<string>('')
  const [shippingUnit, setShippingUnit] = useState<string>('')
  const [note, setNote] = useState<string>('')

  useEffect(() => {
    async function load() {
      try {
        const result = await getAdminOrder(orderId)
        setOrder(result)
        setTrackingCode(result.trackingCode || '')
        setShippingUnit(result.shippingUnit || '')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được đơn hàng')
      }
      setLoading(false)
    }
    load()
  }, [orderId])

  // Đổi trạng thái đơn
  async function handleChangeStatus(next: OrderStatus) {
    if (order === null) {
      return
    }
    // Khi chuyển sang đang giao cần mã vận đơn và đơn vị vận chuyển
    if (next === 'SHIPPING' && (trackingCode.trim() === '' || shippingUnit.trim() === '')) {
      showToast('error', 'Hãy nhập mã vận đơn và đơn vị vận chuyển')
      return
    }
    if (next === 'CANCELLED' && !window.confirm('Hủy đơn hàng này?')) {
      return
    }
    setWorking(true)
    try {
      const result = await updateOrderStatus(order.orderId, {
        status: next,
        trackingCode: trackingCode.trim(),
        shippingUnit: shippingUnit.trim(),
        note: note.trim(),
      })
      setOrder(result)
      setNote('')
      showToast('success', 'Đã chuyển sang: ' + getStatusLabel(next))
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Đổi trạng thái thất bại')
    }
    setWorking(false)
  }

  // Đánh dấu đã thanh toán
  async function handleMarkPaid() {
    if (order === null) {
      return
    }
    setWorking(true)
    try {
      const result = await updateOrderPayment(order.orderId, 'PAID')
      setOrder(result)
      showToast('success', 'Đã đánh dấu đã thanh toán')
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Cập nhật thanh toán thất bại')
    }
    setWorking(false)
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }
  if (order === null) {
    return <Alert type="error" text={error !== '' ? error : 'Không tìm thấy đơn hàng'} />
  }

  const nextStatuses = getNextStatuses(order.status)

  return (
    <div>
      <Link to="/admin/orders" className="text-sm text-info underline">
        &larr; Danh sách đơn hàng
      </Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-mono text-2xl font-bold text-heading">{order.orderCode}</h1>
        <StatusBadge value={order.status} />
        <StatusBadge value={order.paymentStatus} />
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-line bg-card p-4">
          <h2 className="mb-3 font-semibold text-heading">Thông tin giao hàng</h2>
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="inline text-muted">Người nhận: </dt>
              <dd className="inline">{order.receiverName}</dd>
            </div>
            <div>
              <dt className="inline text-muted">SĐT: </dt>
              <dd className="inline font-mono">{order.receiverPhone}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Địa chỉ: </dt>
              <dd className="inline">{order.shippingAddress}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Ngày đặt: </dt>
              <dd className="inline">{formatDateTime(order.createdAt)}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Thanh toán: </dt>
              <dd className="inline">{getPaymentMethodText(order.paymentMethod)}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Vận chuyển: </dt>
              <dd className="inline font-mono">
                {order.shippingUnit ? order.shippingUnit : '-'} / {order.trackingCode ? order.trackingCode : '-'}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-lg border border-line bg-card p-4">
          <h2 className="mb-3 font-semibold text-heading">Cập nhật đơn</h2>
          {nextStatuses.length === 0 && <p className="mb-3 text-sm text-muted">Đơn đã kết thúc, không đổi trạng thái được.</p>}
          {nextStatuses.length > 0 && (
            <div className="space-y-3">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label htmlFor="ship-unit" className="mb-1 block text-sm font-semibold">
                    Đơn vị vận chuyển
                  </label>
                  <input id="ship-unit" className="input-field" value={shippingUnit} onChange={(e) => setShippingUnit(e.target.value)} />
                </div>
                <div>
                  <label htmlFor="ship-code" className="mb-1 block text-sm font-semibold">
                    Mã vận đơn
                  </label>
                  <input id="ship-code" className="input-field font-mono" value={trackingCode} onChange={(e) => setTrackingCode(e.target.value)} />
                </div>
              </div>
              <div>
                <label htmlFor="status-note" className="mb-1 block text-sm font-semibold">
                  Ghi chú
                </label>
                <input id="status-note" className="input-field" value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {nextStatuses.map((next) => (
                  <Button
                    key={next}
                    type="button"
                    variant={next === 'CANCELLED' ? 'secondary' : 'primary'}
                    disabled={working}
                    onClick={() => handleChangeStatus(next)}
                  >
                    {next === 'CANCELLED' ? 'Hủy đơn' : 'Chuyển sang: ' + getStatusLabel(next)}
                  </Button>
                ))}
              </div>
            </div>
          )}
          {order.paymentStatus !== 'PAID' && order.status !== 'CANCELLED' && (
            <div className="mt-4 border-t border-line pt-4">
              <Button type="button" disabled={working} onClick={handleMarkPaid}>
                Đánh dấu đã thanh toán
              </Button>
            </div>
          )}
        </section>
      </div>

      <section className="mt-6 rounded-lg border border-line bg-card p-4">
        <h2 className="mb-3 font-semibold text-heading">Sản phẩm</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line text-muted">
                <th className="py-2">Sản phẩm</th>
                <th className="py-2 text-right">Đơn giá</th>
                <th className="py-2 text-right">SL</th>
                <th className="py-2 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item) => (
                <tr key={item.productId} className="border-b border-line">
                  <td className="py-2">{item.productName}</td>
                  <td className="py-2 text-right">
                    <Price value={item.price} />
                  </td>
                  <td className="py-2 text-right font-mono">{item.quantity}</td>
                  <td className="py-2 text-right">
                    <Price value={item.lineTotal} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-right text-sm">
          Phí vận chuyển: <Price value={order.shippingFee} />
        </p>
        <p className="text-right">
          Tổng cộng: <Price value={order.totalPrice} className="text-lg" />
        </p>
      </section>

      <section className="mt-6 rounded-lg border border-line bg-card p-4">
        <h2 className="mb-3 font-semibold text-heading">Lịch sử trạng thái</h2>
        {order.history.length === 0 && <p className="text-muted">Chưa có lịch sử.</p>}
        <ol className="space-y-3 border-l-2 border-line pl-4">
          {order.history.map((entry, index) => (
            <li key={index} className="text-sm">
              <p>
                {entry.fromStatus ? getStatusLabel(entry.fromStatus) + ' → ' : ''}
                <strong>{getStatusLabel(entry.toStatus)}</strong>
              </p>
              <p className="text-xs text-muted">
                {formatDateTime(entry.changedAt)}
                {entry.changedBy ? ' bởi ' + entry.changedBy : ''}
              </p>
              {entry.note && <p className="text-muted">Ghi chú: {entry.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
