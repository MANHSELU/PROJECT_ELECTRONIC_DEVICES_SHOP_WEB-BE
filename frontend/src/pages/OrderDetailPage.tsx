import { useEffect, useState } from 'react'
import { Link, useParams, useSearchParams } from 'react-router-dom'
import { cancelOrder, getOrder, getPaymentInfo, getVnpayUrl } from '../api/orders'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ConfirmDialog from '../components/ConfirmDialog'
import OrderSteps from '../components/OrderSteps'
import OrderTimeline from '../components/OrderTimeline'
import OrderWarrantySection from '../components/OrderWarrantySection'
import Price from '../components/Price'
import ProductThumb from '../components/ProductThumb'
import Skeleton from '../components/Skeleton'
import { useToast } from '../context/ToastContext'
import { usePageTitle } from '../hooks/usePageTitle'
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
  const [confirmCancel, setConfirmCancel] = useState<boolean>(false)

  const justCreated = searchParams.get('created') === '1'
  const paymentResult = searchParams.get('payment')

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
    setConfirmCancel(false)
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

  function closeConfirm() {
    setConfirmCancel(false)
  }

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

  usePageTitle(order === null ? '' : 'Đơn hàng ' + order.orderCode)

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
  const discountAmount = order.discountAmount ?? 0
  const subtotal = order.totalPrice - order.shippingFee + discountAmount
  let cancelMessage = 'Đơn ' + order.orderCode + ' sẽ bị hủy và không mở lại được. Muốn mua tiếp bạn phải đặt đơn mới.'
  if (order.paymentStatus === 'PAID') {
    cancelMessage = cancelMessage + ' Đơn đã thanh toán, shop sẽ liên hệ để hoàn tiền.'
  }
  const isStaffOrder = order.source === 'STAFF'
  let depositAmount = 0
  if (order.depositAmount !== undefined && order.depositAmount !== null) {
    depositAmount = order.depositAmount
  }
  let remaining = order.totalPrice - depositAmount
  if (order.remaining !== undefined && order.remaining !== null) {
    remaining = order.remaining
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      {justCreated && <Alert type="success" text="Đặt hàng thành công. Cảm ơn bạn đã mua hàng!" />}
      {paymentResult === 'success' && <Alert type="success" text="Thanh toán VNPay thành công." />}
      {paymentResult === 'failed' && (
        <Alert type="error" text="Thanh toán VNPay không thành công. Bạn có thể thử thanh toán lại." />
      )}

      <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">
        Đơn hàng <span className="text-gradient font-mono">{order.orderCode}</span>
      </h1>
      <p className="mt-1 text-sm text-muted">
        Đặt lúc {formatDateTime(order.createdAt)} | Trạng thái: <strong>{statusLabel(order.status)}</strong> | {paymentMethodLabel(order.paymentMethod)}:{' '}
        <strong>{paymentStatusLabel(order.paymentStatus)}</strong>
      </p>

      <div className="mt-6 grid gap-6 md:grid-cols-2">
        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-2 font-display font-bold uppercase tracking-wide text-heading">{order.pickupAtStore ? 'Nhận tại cửa hàng' : 'Giao tới'}</h2>
          <p className="text-ink">{order.receiverName}</p>
          <p className="font-mono text-sm text-ink">{order.receiverPhone}</p>
          {!order.pickupAtStore && <p className="text-sm text-muted">{order.shippingAddress}</p>}
          {order.trackingCode && (
            <p className="mt-2 text-sm text-ink">
              Vận đơn: <span className="font-mono">{order.trackingCode}</span> {order.shippingUnit ?? ''}
            </p>
          )}
        </section>

        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Trạng thái đơn hàng</h2>
          <OrderSteps order={order} />
          <OrderTimeline history={order.history} />
        </section>
      </div>

      <section className="mt-6 notch border border-line bg-card p-4">
        <h2 className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Sản phẩm</h2>
        <ul className="space-y-2 text-sm text-ink">
          {order.items.map((item, index) => (
            <li key={index} className="flex items-center gap-3">
              <ProductThumb url={item.imageUrl} alt="" size={48} />
              {item.productId !== null && (
                <Link to={'/products/' + item.productId} className="min-w-0 flex-1 hover:text-accent">
                  {item.name ? item.name : item.productName} <span className="font-mono text-muted">x{item.quantity}</span>
                </Link>
              )}
              {item.productId === null && (
                <span className="min-w-0 flex-1">
                  {item.name ? item.name : item.productName} <span className="font-mono text-muted">x{item.quantity}</span>
                </span>
              )}
              <Price value={item.lineTotal} />
            </li>
          ))}
        </ul>
        <div className="mt-3 flex justify-between border-t border-line pt-2 text-sm text-ink">
          <span>Tạm tính</span>
          <Price value={subtotal} />
        </div>
        {discountAmount > 0 && (
          <div className="flex justify-between text-sm text-success">
            <span>Giảm giá{order.voucherCode ? ' (' + order.voucherCode + ')' : ''}</span>
            <span>
              - <Price value={discountAmount} />
            </span>
          </div>
        )}
        <div className="flex justify-between text-sm text-ink">
          <span>Phí vận chuyển</span>
          <Price value={order.shippingFee} />
        </div>
        <div className="flex justify-between border-t border-line pt-2 text-lg font-bold text-heading">
          <span>Tổng cộng</span>
          <Price value={order.totalPrice} className="text-gradient text-xl" />
        </div>
        {depositAmount > 0 && (
          <div className="flex justify-between text-sm text-ink">
            <span>Đã cọc</span>
            <Price value={depositAmount} />
          </div>
        )}
        {depositAmount > 0 && (
          <div className="flex justify-between text-sm font-semibold text-heading">
            <span>Còn lại</span>
            <Price value={remaining} />
          </div>
        )}
      </section>

      {paymentInfo !== null && (
        <section className="mt-6 notch border border-line bg-card p-4">
          <h2 className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Chuyển khoản ngân hàng</h2>
          <div className="flex flex-wrap gap-6">
            <img src={paymentInfo.qrImageUrl} alt="Mã VietQR để chuyển khoản" className="h-48 w-48 bg-white object-contain p-1" />
            <dl className="space-y-1 text-sm text-ink">
              <div>Ngân hàng: <span className="font-mono">{paymentInfo.bankName}</span></div>
              <div>Số tài khoản: <span className="font-mono">{paymentInfo.accountNumber}</span></div>
              <div>Chủ tài khoản: <span className="font-mono">{paymentInfo.accountOwner}</span></div>
              <div>Số tiền: <Price value={paymentInfo.amount} /></div>
              <div>Nội dung: <span className="font-mono font-bold">{paymentInfo.transferContent}</span></div>
            </dl>
          </div>
        </section>
      )}

      <OrderWarrantySection orderId={orderId} />

      <div className="mt-6 flex flex-wrap items-center gap-3">
        {canPayVnpay && (
          <Button type="button" variant="primary" disabled={busy} onClick={handlePayVnpay}>
            Thanh toán với VNPay
          </Button>
        )}
        {order.status === 'PENDING' && !isStaffOrder && (
          <Button type="button" disabled={busy} onClick={() => setConfirmCancel(true)}>
            Hủy đơn hàng
          </Button>
        )}
        <Link to="/orders" className="text-accent underline">
          Xem tất cả đơn hàng
        </Link>
      </div>

      {confirmCancel && (
        <ConfirmDialog
          title="Hủy đơn hàng"
          message={cancelMessage}
          confirmLabel="Hủy đơn"
          cancelLabel="Giữ đơn"
          busy={busy}
          onConfirm={handleCancel}
          onCancel={closeConfirm}
        />
      )}
    </div>
  )
}
