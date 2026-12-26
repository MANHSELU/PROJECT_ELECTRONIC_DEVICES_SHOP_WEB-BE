import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminOrder, updateOrderStatus } from '../../api/admin'
import OrderPaymentSection from '../../components/admin/OrderPaymentSection'
import type { PaymentReceipt } from '../../types/cash'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import Price from '../../components/Price'
import ProductThumb from '../../components/ProductThumb'
import StaffOrderEditForm from '../../components/admin/StaffOrderEditForm'
import StatusBadge, { getStatusLabel } from '../../components/admin/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { OrderDetail, OrderStatus } from '../../types/admin'
import { getCustomerProfilePath } from '../../utils/customerLinks'
import { formatDateTime } from '../../utils/formatDate'
import { canDoSales } from '../../utils/roles'
import { fulfillmentClass, fulfillmentLabel, sourceLabel } from '../../utils/orderLabels'
import { numberOrZero } from '../../utils/cashLabels'
import { formatPrice } from '../../utils/formatPrice'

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
  if (method === 'CASH') {
    return 'Tiền mặt tại cửa hàng'
  }
  return method
}

function getNextStatuses(order: OrderDetail): OrderStatus[] {
  const status = order.status
  if (status === 'PENDING') {
    if (order.needsAssembly) {
      return ['WAITING_ASSEMBLY', 'CANCELLED']
    }
    return ['READY', 'CANCELLED']
  }
  if (status === 'WAITING_STOCK' || status === 'WAITING_ASSEMBLY' || status === 'ASSEMBLING') {
    return ['CANCELLED']
  }
  if (status === 'READY') {
    if (order.pickupAtStore) {
      return ['DELIVERED', 'CANCELLED']
    }
    return ['SHIPPING', 'CANCELLED']
  }
  if (status === 'SHIPPING') {
    return ['DELIVERED', 'READY', 'CANCELLED']
  }
  return []
}

function getAutoStepText(status: OrderStatus): string {
  if (status === 'WAITING_STOCK') {
    return 'Đơn tự chuyển bước khi mọi món đặt nhà cung cấp đã về (xem trang Đặt hàng NCC).'
  }
  if (status === 'WAITING_ASSEMBLY' || status === 'ASSEMBLING') {
    return 'Kỹ thuật viên nhận, lắp và hoàn tất ở trang Lắp ráp máy; xong đơn tự chuyển sang Sẵn sàng giao.'
  }
  return ''
}

function getButtonText(current: OrderStatus, next: OrderStatus): string {
  if (current === 'SHIPPING' && next === 'READY') {
    return 'Giao không được, giao lại'
  }
  if (current === 'SHIPPING' && next === 'CANCELLED') {
    return 'Giao không được, hủy đơn'
  }
  if (next === 'CANCELLED') {
    return 'Hủy đơn'
  }
  if (next === 'DELIVERED') {
    return 'Khách đã nhận hàng'
  }
  return 'Chuyển sang: ' + getStatusLabel(next)
}

function keepCancelOnly(statuses: OrderStatus[]): OrderStatus[] {
  const result: OrderStatus[] = []
  for (let i = 0; i < statuses.length; i++) {
    if (statuses[i] === 'CANCELLED') {
      result.push(statuses[i])
    }
  }
  return result
}

export default function AdminOrderDetailPage() {
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const params = useParams()
  const orderId = Number(params.id)
  const { showToast } = useToast()
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [working, setWorking] = useState<boolean>(false)

  const [trackingCode, setTrackingCode] = useState<string>('')
  const [shippingUnit, setShippingUnit] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [receiptCount, setReceiptCount] = useState<number>(0)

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

  async function handleChangeStatus(next: OrderStatus) {
    if (order === null) {
      return
    }
    if (next === 'SHIPPING' && (trackingCode.trim() === '' || shippingUnit.trim() === '')) {
      showToast('error', 'Hãy nhập mã vận đơn và đơn vị vận chuyển')
      return
    }
    const failedDelivery = order.status === 'SHIPPING' && next !== 'DELIVERED'
    if (failedDelivery && note.trim() === '') {
      showToast('error', 'Hãy ghi lý do giao không thành công vào ô Ghi chú')
      return
    }
    let question = ''
    if (next === 'CANCELLED') {
      question = 'Hủy đơn hàng này?'
    }
    if (failedDelivery) {
      question = 'Hàng đã về lại cửa hàng chưa? Chỉ bấm OK khi đã nhận lại hàng.'
    }
    const paid = numberOrZero(order.paidAmount)
    if (next === 'CANCELLED' && paid > 0) {
      question = question + '\n\nĐơn đã thu ' + formatPrice(paid) + '. Sau khi hủy phải hoàn lại tiền cho khách.'
    }
    if (question !== '' && !window.confirm(question)) {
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
      setTrackingCode(result.trackingCode || '')
      setNote('')
      showToast('success', 'Đã chuyển sang: ' + getStatusLabel(next))
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Đổi trạng thái thất bại')
    }
    setWorking(false)
  }

  function handleReceiptsLoaded(receipts: PaymentReceipt[]) {
    setReceiptCount(receipts.length)
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }
  if (order === null) {
    return <Alert type="error" text={error !== '' ? error : 'Không tìm thấy đơn hàng'} />
  }

  let nextStatuses = getNextStatuses(order)
  let statusTitle = 'Cập nhật trạng thái'
  let noStatusText = 'Đơn đã kết thúc, không đổi trạng thái được.'
  if (!canSell) {
    nextStatuses = keepCancelOnly(nextStatuses)
    statusTitle = 'Hủy đơn'
    noStatusText = 'Đơn này không hủy được nữa.'
  }
  const autoStepText = getAutoStepText(order.status)
  const isStaff = order.source === 'STAFF'
  const canEditStaff = canSell && isStaff && order.status !== 'CANCELLED' && order.status !== 'DELIVERED'
  let deposit = 0
  if (order.depositAmount !== null) {
    deposit = order.depositAmount
  }
  let remaining = order.totalPrice - deposit
  if (order.remaining !== null) {
    remaining = order.remaining
  }
  let customerName = order.receiverName
  if (order.customerName) {
    customerName = order.customerName
  }
  let customerPhone = order.receiverPhone
  if (order.customerPhone) {
    customerPhone = order.customerPhone
  }
  const customerProfilePath = getCustomerProfilePath(customerPhone, null)

  return (
    <div>
      <Link to="/admin/orders" className="text-sm text-brand underline">
        &larr; Danh sách đơn hàng
      </Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">
          Chi tiết đơn hàng <span className="font-mono normal-case">{order.orderCode}</span>
        </h1>
        <span className={isStaff ? 'notch-sm border border-info bg-soft px-2 py-0.5 font-display text-xs font-semibold text-info' : 'notch-sm border border-line-strong bg-soft px-2 py-0.5 font-display text-xs font-semibold text-muted'}>
          {sourceLabel(order.source)}
        </span>
        <StatusBadge value={order.status} />
        <StatusBadge value={order.paymentStatus} />
        {canSell && order.status === 'DELIVERED' && (
          <ButtonLink to={'/admin/warranties/new?orderId=' + order.orderId} className="ml-auto">
            Tạo phiếu bảo hành
          </ButtonLink>
        )}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Khách hàng và giao nhận</h2>
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="inline text-muted">Khách hàng: </dt>
              <dd className="inline text-heading">
                {customerProfilePath === null && customerName}
                {customerProfilePath !== null && (
                  <Link to={customerProfilePath} className="text-brand hover:underline">
                    {customerName}
                  </Link>
                )}
              </dd>
            </div>
            <div>
              <dt className="inline text-muted">SĐT: </dt>
              <dd className="inline font-mono text-heading">
                {customerProfilePath === null && customerPhone}
                {customerProfilePath !== null && (
                  <Link to={customerProfilePath} className="text-brand hover:underline">
                    {customerPhone}
                  </Link>
                )}
              </dd>
            </div>
            <div>
              <dt className="inline text-muted">Nhận hàng: </dt>
              <dd className="inline text-heading">{order.pickupAtStore ? 'Khách nhận tại cửa hàng' : order.shippingAddress}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Ngày đặt: </dt>
              <dd className="inline text-heading">{formatDateTime(order.createdAt)}</dd>
            </div>
            {order.createdByName && (
              <div>
                <dt className="inline text-muted">Người lên đơn: </dt>
                <dd className="inline text-heading">{order.createdByName}</dd>
              </div>
            )}
            {order.quoteId !== null && order.quoteCode && (
              <div>
                <dt className="inline text-muted">Báo giá: </dt>
                <dd className="inline">
                  <Link to={'/admin/quotes/' + order.quoteId} className="font-mono text-brand underline">
                    {order.quoteCode}
                  </Link>
                </dd>
              </div>
            )}
            <div>
              <dt className="inline text-muted">Thanh toán: </dt>
              <dd className="inline text-heading">{getPaymentMethodText(order.paymentMethod)}</dd>
            </div>
            {!order.pickupAtStore && (
              <div>
                <dt className="inline text-muted">Vận chuyển: </dt>
                <dd className="inline font-mono text-heading">
                  {order.shippingUnit ? order.shippingUnit : '-'} / {order.trackingCode ? order.trackingCode : '-'}
                </dd>
              </div>
            )}
            <div>
              <dt className="inline text-muted">Lắp ráp: </dt>
              <dd className="inline text-heading">{order.needsAssembly ? 'Cần lắp ráp' : 'Không'}</dd>
            </div>
            {order.needsAssembly && (
              <div>
                <dt className="inline text-muted">Kỹ thuật viên: </dt>
                <dd className="inline text-heading">{order.assignedTechnicianName ? order.assignedTechnicianName : 'Chưa có người nhận'}</dd>
              </div>
            )}
            {order.assemblyStartedAt && (
              <div>
                <dt className="inline text-muted">Bắt đầu lắp: </dt>
                <dd className="inline text-heading">{formatDateTime(order.assemblyStartedAt)}</dd>
              </div>
            )}
            {order.assemblyFinishedAt && (
              <div>
                <dt className="inline text-muted">Lắp xong: </dt>
                <dd className="inline text-heading">{formatDateTime(order.assemblyFinishedAt)}</dd>
              </div>
            )}
            {order.assemblyNote && (
              <div>
                <dt className="inline text-muted">Ghi chú lắp: </dt>
                <dd className="inline whitespace-pre-line text-heading">{order.assemblyNote}</dd>
              </div>
            )}
            {order.note && (
              <div>
                <dt className="inline text-muted">Ghi chú đơn: </dt>
                <dd className="inline whitespace-pre-line text-heading">{order.note}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">{statusTitle}</h2>
          {autoStepText !== '' && <p className="mb-3 text-sm text-info">{autoStepText}</p>}
          {nextStatuses.length === 0 && <p className="mb-3 text-sm text-muted">{noStatusText}</p>}
          {nextStatuses.length > 0 && (
            <div className="space-y-3">
              {nextStatuses.includes('SHIPPING') && (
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
              )}
              <div>
                <label htmlFor="status-note" className="mb-1 block text-sm font-semibold">
                  {order.status === 'SHIPPING' ? 'Ghi chú (bắt buộc nếu giao không được)' : 'Ghi chú'}
                </label>
                <input id="status-note" className="input-field" maxLength={255} value={note} onChange={(e) => setNote(e.target.value)} />
              </div>
              <div className="flex flex-wrap gap-2">
                {nextStatuses.map((next) => (
                  <Button
                    key={next}
                    type="button"
                    variant={next === 'CANCELLED' || (order.status === 'SHIPPING' && next === 'READY') ? 'secondary' : 'primary'}
                    disabled={working}
                    onClick={() => handleChangeStatus(next)}
                  >
                    {getButtonText(order.status, next)}
                  </Button>
                ))}
              </div>
            </div>
          )}
        </section>
      </div>

      <OrderPaymentSection order={order} onOrderChanged={setOrder} onReceiptsLoaded={handleReceiptsLoaded} />

      {canEditStaff && (
        <section className="notch mt-6 border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Sửa đơn tại quầy</h2>
          <p className="mb-3 text-xs text-muted">Chỉ sửa được tiền cọc, lắp ráp, giao nhận, thanh toán và ghi chú. Sai dòng hàng hoặc giá thì hủy đơn và lên đơn mới.</p>
          <StaffOrderEditForm key={order.orderId + '-' + order.status + '-' + String(order.depositAmount) + '-' + receiptCount} order={order} hasReceipts={receiptCount > 0} onSaved={setOrder} />
        </section>
      )}

      <section className="notch mt-6 border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Sản phẩm</h2>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2">Sản phẩm</th>
                <th className="px-2 py-2">Tình trạng</th>
                <th className="px-2 py-2 text-right">Đơn giá</th>
                <th className="px-2 py-2 text-right">SL</th>
                <th className="px-2 py-2 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => {
                let itemName = item.productName
                if (item.name) {
                  itemName = item.name
                }
                return (
                  <tr key={item.orderDetailId ? item.orderDetailId : index} className="row-glow border-b border-line even:bg-soft/40">
                    <td className="px-2 py-2">
                      <div className="flex items-center gap-3">
                        <ProductThumb url={item.imageUrl} alt="" size={48} />
                        <div className="min-w-0">
                          {itemName}
                          {item.lineType === 'CUSTOM' && (
                            <span className="notch-sm ml-2 border border-line-strong bg-soft px-1.5 py-0.5 text-xs text-accent">Gõ tay</span>
                          )}
                          {item.spec && <p className="whitespace-pre-line text-xs text-muted">{item.spec}</p>}
                        </div>
                      </div>
                    </td>
                    <td className="px-2 py-2">
                      {fulfillmentLabel(item.fulfillment) !== '' && (
                        <span className={'notch-sm inline-block whitespace-nowrap border bg-soft px-2 py-0.5 text-xs ' + fulfillmentClass(item.fulfillment)}>
                          {fulfillmentLabel(item.fulfillment)}
                        </span>
                      )}
                    </td>
                    <td className="px-2 py-2 text-right">
                      <Price value={item.price} />
                    </td>
                    <td className="px-2 py-2 text-right font-mono">{item.quantity}</td>
                    <td className="px-2 py-2 text-right">
                      <Price value={item.lineTotal} />
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <p className="mt-3 text-right text-sm">
          Phí vận chuyển: <Price value={order.shippingFee} />
        </p>
        <p className="text-right">
          Tổng cộng: <Price value={order.totalPrice} className="text-lg" />
        </p>
        {deposit > 0 && (
          <p className="text-right text-sm">
            Đã cọc: <Price value={deposit} />
          </p>
        )}
        {(isStaff || deposit > 0) && (
          <p className="text-right font-semibold">
            Còn lại: <Price value={remaining} />
          </p>
        )}
      </section>

      <section className="notch mt-6 border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Lịch sử trạng thái</h2>
        {order.history.length === 0 && <p className="text-muted">Chưa có lịch sử.</p>}
        <ol className="ml-2 space-y-4 border-l-2 border-line-strong pl-5">
          {order.history.map((entry, index) => (
            <li key={index} className="relative text-sm">
              <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-gradient shadow-[0_0_8px_rgb(var(--color-glow))]" aria-hidden="true" />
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
