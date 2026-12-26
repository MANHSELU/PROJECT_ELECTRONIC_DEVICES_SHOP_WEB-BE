import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getAdminOrder } from '../../api/admin'
import { createOrderReceipt, getOrderReceipts, markOrderPaid } from '../../api/cashReceipts'
import Button from '../Button'
import Price from '../Price'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { OrderDetail } from '../../types/admin'
import type { PaymentReceipt, ReceiptRequest } from '../../types/cash'
import { getReceiptAmountClass, getReceiptMethodLabel, getReceiptTypeLabel, getSignedAmount, numberOrZero } from '../../utils/cashLabels'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import { canDoSales } from '../../utils/roles'
import ReceiptDialog from './ReceiptDialog'
import type { ReceiptDialogMode } from './ReceiptDialog'

interface OrderPaymentSectionProps {
  order: OrderDetail
  onOrderChanged: (order: OrderDetail) => void
  onReceiptsLoaded: (receipts: PaymentReceipt[]) => void
}

function sumReceiptPaid(receipts: PaymentReceipt[]): number {
  let total = 0
  for (let i = 0; i < receipts.length; i++) {
    if (!receipts[i].cancelled) {
      total = total + getSignedAmount(receipts[i])
    }
  }
  return total
}

export default function OrderPaymentSection({ order, onOrderChanged, onReceiptsLoaded }: OrderPaymentSectionProps) {
  const { showToast } = useToast()
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([])
  const [dialogMode, setDialogMode] = useState<ReceiptDialogMode | null>(null)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  async function loadReceipts() {
    try {
      const data = await getOrderReceipts(order.orderId)
      setReceipts(data)
      onReceiptsLoaded(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  useEffect(() => {
    loadReceipts()
  }, [order.orderId])

  async function reloadAll() {
    const freshOrder = await getAdminOrder(order.orderId)
    onOrderChanged(freshOrder)
    await loadReceipts()
  }

  async function handleSubmit(data: ReceiptRequest) {
    setSaving(true)
    try {
      if (dialogMode === 'MARK_PAID') {
        await markOrderPaid(order.orderId, data.method, data.note)
        showToast('success', 'Đã thu đủ tiền đơn hàng')
      } else {
        const receipt = await createOrderReceipt(order.orderId, data)
        showToast('success', 'Đã lập phiếu ' + receipt.code)
      }
      setDialogMode(null)
      await reloadAll()
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setSaving(false)
  }

  async function handleMarkPaidDirectly() {
    setSaving(true)
    try {
      await markOrderPaid(order.orderId, 'BANK_TRANSFER', '')
      showToast('success', 'Đã đánh dấu đã thanh toán')
      await reloadAll()
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setSaving(false)
  }

  function handleMarkPaidClick() {
    if (remaining <= 0 || order.paymentMethod === 'VNPAY') {
      handleMarkPaidDirectly()
      return
    }
    setDialogMode('MARK_PAID')
  }

  const remaining = numberOrZero(order.remaining)
  let paidAmount = numberOrZero(order.paidAmount)
  if (order.paidAmount === undefined || order.paidAmount === null) {
    paidAmount = order.totalPrice - remaining
  }
  let receiptPaid = sumReceiptPaid(receipts)
  if (receipts.length === 0) {
    receiptPaid = paidAmount
  }
  const refundDue = numberOrZero(order.refundDue)
  const isCancelled = order.status === 'CANCELLED'
  const canCollect = canSell && !isCancelled && remaining > 0
  const canRefund = canSell && receiptPaid > 0
  const canMarkPaid = canSell && !isCancelled && order.paymentStatus !== 'PAID'

  let dialogDefault = remaining
  let dialogMax = remaining
  if (dialogMode === 'REFUND') {
    dialogDefault = receiptPaid
    dialogMax = receiptPaid
  }

  return (
    <section className="notch mt-6 border border-line bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-semibold uppercase tracking-wide text-heading">Thanh toán</h2>
        <div className="flex flex-wrap gap-2">
          {canCollect && (
            <Button type="button" variant="primary" disabled={saving} onClick={() => setDialogMode('COLLECT')}>
              Thu tiền
            </Button>
          )}
          {canMarkPaid && (
            <Button type="button" disabled={saving} onClick={handleMarkPaidClick}>
              Xác nhận đã thu đủ
            </Button>
          )}
          {canRefund && (
            <Button type="button" disabled={saving} onClick={() => setDialogMode('REFUND')}>
              Hoàn tiền
            </Button>
          )}
          <Link to={'/admin/orders/' + order.orderId + '/invoice'} className="btn btn-secondary">
            In hóa đơn
          </Link>
        </div>
      </div>

      {refundDue > 0 && (
        <p role="alert" className="notch-sm mb-4 border border-danger bg-soft p-3 text-sm text-danger">
          Đơn đã hủy nhưng còn giữ {formatPrice(refundDue)} của khách. {canSell ? 'Bấm "Hoàn tiền" sau khi đã trả lại cho khách.' : 'Nhân viên bán hàng cần hoàn lại cho khách.'}
        </p>
      )}

      <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-3">
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Tổng đơn</dt>
          <dd><Price value={order.totalPrice} /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Đã thu</dt>
          <dd><Price value={paidAmount} className="text-success" /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Còn lại</dt>
          <dd><Price value={remaining} className={remaining > 0 ? 'text-warning' : ''} /></dd>
        </div>
      </dl>

      {error !== '' && <p className="mb-2 text-sm text-danger">{error}</p>}
      {receipts.length === 0 && <p className="text-sm text-muted">Chưa có phiếu thu nào cho đơn này.</p>}
      {receipts.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2">Mã phiếu</th>
                <th className="px-2 py-2">Thời gian</th>
                <th className="px-2 py-2">Loại</th>
                <th className="px-2 py-2">Hình thức</th>
                <th className="px-2 py-2 text-right">Số tiền</th>
                <th className="px-2 py-2">Người lập</th>
                <th className="px-2 py-2">Ghi chú</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => (
                <tr key={receipt.id} className="border-b border-line">
                  <td className="px-2 py-2 font-mono">{receipt.code}</td>
                  <td className="px-2 py-2 whitespace-nowrap">{formatDateTime(receipt.createdAt)}</td>
                  <td className="px-2 py-2">{getReceiptTypeLabel(receipt.type)}</td>
                  <td className="px-2 py-2">{getReceiptMethodLabel(receipt.method)}</td>
                  <td className={'px-2 py-2 text-right ' + getReceiptAmountClass(receipt)}>{formatPrice(receipt.amount)}</td>
                  <td className="px-2 py-2">{receipt.createdByName}</td>
                  <td className="px-2 py-2 text-xs">
                    {receipt.note}
                    {receipt.cancelled && <p className="text-danger">Đã hủy: {receipt.cancelReason}</p>}
                  </td>
                  <td className="px-2 py-2">
                    <Link to={'/admin/receipts/' + receipt.id + '/print'} className="text-brand hover:underline">
                      In
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialogMode !== null && (
        <ReceiptDialog
          mode={dialogMode}
          orderCode={order.orderCode}
          defaultAmount={dialogDefault}
          maxAmount={dialogMax}
          saving={saving}
          onClose={() => setDialogMode(null)}
          onSubmit={handleSubmit}
        />
      )}
    </section>
  )
}
