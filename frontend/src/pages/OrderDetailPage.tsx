import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { cancelOrder, getOrder, getPaymentInfo, getVnpayUrl } from '../api/orders'
import Alert from '../components/Alert'
import Button from '../components/Button'
import OrderTimeline from '../components/OrderTimeline'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import { useToast } from '../context/ToastContext'
import type { Order, PaymentInfo } from '../types/order'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { formatDateTime, paymentMethodLabel, paymentStatusLabel, statusLabel } from '../utils/orderLabels'

export default function OrderDetailPage() {
  const params = useParams()
  const orderId = Number(params.id)
  const [searchParams] = useSearchParams()
  const { showToast } = useToast()
  const redirectOn401 = useRedirectOn401()

  const [order, setOrder] = useState<Order | null>(null)
  const [paymentInfo, setPaymentInfo] = useState<PaymentInfo | null>(null)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  // ?created=1 sau khi đặt hàng, ?payment=success|failed sau khi trả về từ VNPay
  const justCreated = searchParams.get('created') === '1'
  const paymentResult = searchParams.get('payment')

  // Tải đơn hàng, và thông tin chuyển khoản nếu cần
  async function loadOrder() {
    try {
      const data = await getOrder(orderId)
      setOrder(data)
      if (data.paymentMethod === 'BANK_TRANSFER' && data.paymentStatus !== 'PAID') {
        const info = await getPaymentInfo(orderId)
        setPaymentInfo(info)
      }
    } catch (err) {
      if (!redirectOn401(err)) {
        setError(getErrorText(err))
      }
    }
  }

  useEffect(() => {
    loadOrder()
  }, [orderId])

  async function handleCancel() {
    setBusy(true)
    try {
      const data = await cancelOrder(orderId)
      setOrder(data)
      showToast('success', 'Đã hủy đơn hàng')
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
    setBusy(false)
  }

  // Lấy link VNPay rồi chuyển trình duyệt sang cổng thanh toán
  async function handlePayVnpay() {
    setBusy(true)
    try {
      const data = await getVnpayUrl(orderId)
      window.location.href = data.paymentUrl
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
      setBusy(false)
    }
  }

  if (order === null) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 px-4 py-8">
        {error !== '' && <Alert type="error" text={error} />}
        <Skeleton className="h-8 w-64" />
        <Skeleton className="h-40" />
      </div>
    )
  }

  const canPayVnpay = order.paymentMethod === 'VNPAY' && order.paymentStatus !== 'PAID' && order.status === 'PENDING'
  // total = tạm tính - giảm giá + phí ship, nên tạm tính = total - ship + giảm giá
  const discountAmount = order.discountAmount ?? 0
  const subtotal = order.totalPrice - order.shippingFee + discountAmount

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {justCreated && <Alert type="success" text="Đặt hàng thành công. Cảm ơn bạn đã mua hàng!" />}
      {paymentResult === 'success' && <Alert type="success" text="Thanh toán VNPay thành công." />}
      {paymentResult === 'failed' && (
        <Alert type="error" text="Thanh toán VNPay không thành công. Bạn có thể thử thanh toán lại." />
      )}

      <h1 className="text-2xl font-bold text-navy">
        Đơn hàng <span className="font-mono">{order.orderCode}</span>
      </h1>
      <p className="mt-1 text-sm text-muted">
        Đặt lúc {formatDateTime(order.createdAt)} | Trạng thái: <strong>{statusLabel(order.status)}</strong> | {paymentMethodLabel(order.paymentMethod)}:{' '}
        <strong>{paymentStatusLabel(order.paymentStatus)}</strong>
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-bold text-navy">Giao tới</h2>
          <p>{order.receiverName}</p>
          <p className="font-mono text-sm">{order.receiverPhone}</p>
          <p className="text-sm text-muted">{order.shippingAddress}</p>
          {order.trackingCode && (
            <p className="mt-2 text-sm">
              Vận đơn: <span className="font-mono">{order.trackingCode}</span> {order.shippingUnit ?? ''}
            </p>
          )}
        </section>

        <section className="rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-bold text-navy">Trạng thái đơn hàng</h2>
          <OrderTimeline history={order.history} />
        </section>
      </div>

      <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
        <h2 className="mb-2 font-bold text-navy">Sản phẩm</h2>
        <ul className="space-y-1 text-sm">
          {order.items.map((item) => (
            <li key={item.productId} className="flex justify-between gap-2">
              <Link to={'/products/' + item.productId} className="hover:underline">
                {item.productName} <span className="font-mono text-muted">x{item.quantity}</span>
              </Link>
              <Price value={item.lineTotal} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-slate-200 pt-2 text-sm">
          <span>Tạm tính</span>
          <Price value={subtotal} />
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-sm">
            <span>Giảm giá{order.voucherCode ? ' (' + order.voucherCode + ')' : ''}</span>
            <span>
              - <Price value={discountAmount} />
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm">
          <span>Phí vận chuyển</span>
          <Price value={order.shippingFee} />
        </div>
        <div className="flex justify-between text-lg font-bold">
          <span>Tổng cộng</span>
          <Price value={order.totalPrice} className="text-navy" />
        </div>
      </section>

      {paymentInfo !== null && (
        <section className="mt-6 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="mb-2 font-bold text-navy">Chuyển khoản ngân hàng</h2>
          <div className="flex flex-wrap gap-6">
            <img src={paymentInfo.qrImageUrl} alt="Mã VietQR để chuyển khoản" className="h-48 w-48 object-contain" />
            <dl className="space-y-1 text-sm">
              <div>Ngân hàng: <span className="font-mono">{paymentInfo.bankName}</span></div>
              <div>Số tài khoản: <span className="font-mono">{paymentInfo.accountNumber}</span></div>
              <div>Chủ tài khoản: <span className="font-mono">{paymentInfo.accountOwner}</span></div>
              <div>Số tiền: <Price value={paymentInfo.amount} /></div>
              <div>Nội dung: <span className="font-mono font-bold">{paymentInfo.transferContent}</span></div>
            </dl>
          </div>
        </section>
      )}

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {canPayVnpay && (
          <Button type="button" variant="primary" disabled={busy} onClick={handlePayVnpay}>
            Thanh toán với VNPay
          </Button>
        )}
        {order.status === 'PENDING' && (
          <Button type="button" disabled={busy} onClick={handleCancel}>
            Hủy đơn hàng
          </Button>
        )}
        <Link to="/orders" className="text-info underline">
          Xem tất cả đơn hàng
        </Link>
      </div>
    </div>
  )
}
