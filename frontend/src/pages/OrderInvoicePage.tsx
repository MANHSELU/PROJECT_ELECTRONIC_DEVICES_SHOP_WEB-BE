import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getAdminOrder } from '../api/admin'
import { getOrderReceipts } from '../api/cashReceipts'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PrintSheetHeader from '../components/admin/PrintSheetHeader'
import SignatureRow from '../components/admin/SignatureRow'
import type { OrderDetail } from '../types/admin'
import type { PaymentReceipt } from '../types/cash'
import { getReceiptMethodLabel, getReceiptTypeLabel, numberOrZero } from '../utils/cashLabels'
import { formatDateTime } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'
import { getErrorText } from '../utils/errors'

function pickActiveReceipts(receipts: PaymentReceipt[]): PaymentReceipt[] {
  const result: PaymentReceipt[] = []
  for (let i = 0; i < receipts.length; i++) {
    if (!receipts[i].cancelled) {
      result.push(receipts[i])
    }
  }
  return result
}

export default function OrderInvoicePage() {
  const params = useParams()
  const orderId = Number(params.id)
  const [order, setOrder] = useState<OrderDetail | null>(null)
  const [receipts, setReceipts] = useState<PaymentReceipt[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadInvoice() {
      setLoading(true)
      try {
        const orderData = await getAdminOrder(orderId)
        const receiptData = await getOrderReceipts(orderId)
        setOrder(orderData)
        setReceipts(pickActiveReceipts(receiptData))
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadInvoice()
  }, [orderId])

  let customerName = ''
  let customerPhone = ''
  let addressText = ''
  let subtotal = 0
  let discount = 0
  let paidAmount = 0
  let remaining = 0
  if (order !== null) {
    customerName = order.receiverName
    if (order.customerName) {
      customerName = order.customerName
    }
    customerPhone = order.receiverPhone
    if (order.customerPhone) {
      customerPhone = order.customerPhone
    }
    addressText = order.shippingAddress
    if (order.pickupAtStore) {
      addressText = 'Nhận tại cửa hàng'
    }
    for (let i = 0; i < order.items.length; i++) {
      subtotal = subtotal + order.items[i].lineTotal
    }
    discount = subtotal + numberOrZero(order.shippingFee) - order.totalPrice
    remaining = numberOrZero(order.remaining)
    paidAmount = order.totalPrice - remaining
    if (order.paidAmount !== undefined && order.paidAmount !== null) {
      paidAmount = order.paidAmount
    }
  }

  return (
    <div className="min-h-screen bg-page p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={'/admin/orders/' + orderId} className="text-sm text-brand hover:underline">
          ← Quay lại đơn hàng
        </Link>
        <Button type="button" variant="primary" onClick={() => window.print()} disabled={order === null}>
          In hóa đơn
        </Button>
      </div>
      {loading && <p className="text-center text-muted">Đang tải...</p>}
      {error !== '' && (
        <div className="mx-auto max-w-[210mm]">
          <Alert type="error" text={error} />
        </div>
      )}
      {order !== null && (
        <div className="print-sheet notch mx-auto w-full max-w-[210mm] border border-line bg-card p-6 text-ink md:p-10">
          <PrintSheetHeader title="Hóa đơn bán lẻ" code={order.orderCode} dateText={'Ngày đặt: ' + formatDateTime(order.createdAt)} />

          <div className="mb-6 grid gap-2 text-sm sm:grid-cols-2">
            <div>
              <p className="font-display text-xs uppercase tracking-wide text-muted">Khách hàng</p>
              <p className="font-semibold text-heading">{customerName}</p>
              <p className="font-mono">{customerPhone}</p>
              <p className="text-muted">{addressText}</p>
            </div>
            <div className="sm:text-right">
              <p className="font-display text-xs uppercase tracking-wide text-muted">Nhân viên bán hàng</p>
              <p className="font-semibold text-heading">{order.createdByName ? order.createdByName : '-'}</p>
            </div>
          </div>

          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="border-b border-line p-2">#</th>
                <th className="border-b border-line p-2">Sản phẩm</th>
                <th className="border-b border-line p-2 text-right">SL</th>
                <th className="border-b border-line p-2 text-right">Đơn giá</th>
                <th className="border-b border-line p-2 text-right">Thành tiền</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={item.orderDetailId ? item.orderDetailId : index} className="align-top">
                  <td className="border-b border-line p-2 font-mono">{index + 1}</td>
                  <td className="border-b border-line p-2">
                    <p className="font-semibold text-heading">{item.name ? item.name : item.productName}</p>
                    {item.spec && <p className="whitespace-pre-line text-xs text-muted">{item.spec}</p>}
                  </td>
                  <td className="border-b border-line p-2 text-right font-mono">{item.quantity}</td>
                  <td className="border-b border-line p-2 text-right font-mono">{formatPrice(item.price)}</td>
                  <td className="border-b border-line p-2 text-right font-mono">{formatPrice(item.lineTotal)}</td>
                </tr>
              ))}
            </tbody>
          </table>

          <dl className="ml-auto mt-4 w-full max-w-xs space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tiền hàng</dt>
              <dd className="font-mono">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Phí vận chuyển</dt>
              <dd className="font-mono">{formatPrice(numberOrZero(order.shippingFee))}</dd>
            </div>
            {discount > 0 && (
              <div className="flex justify-between">
                <dt className="text-muted">Giảm giá</dt>
                <dd className="font-mono">-{formatPrice(discount)}</dd>
              </div>
            )}
            <div className="flex justify-between border-t border-line pt-1 font-display text-lg font-bold text-heading">
              <dt>Tổng cộng</dt>
              <dd className="font-mono text-brand">{formatPrice(order.totalPrice)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Đã thanh toán</dt>
              <dd className="font-mono">{formatPrice(paidAmount)}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt className="text-heading">Còn lại</dt>
              <dd className="font-mono">{formatPrice(remaining)}</dd>
            </div>
          </dl>

          {receipts.length > 0 && (
            <div className="mt-6">
              <h2 className="mb-2 font-display text-sm font-semibold uppercase tracking-wide text-heading">Các lần thanh toán</h2>
              <table className="w-full border-collapse text-left text-sm">
                <tbody>
                  {receipts.map((receipt) => (
                    <tr key={receipt.id}>
                      <td className="border-b border-line p-2 font-mono">{receipt.code}</td>
                      <td className="border-b border-line p-2">{formatDateTime(receipt.createdAt)}</td>
                      <td className="border-b border-line p-2">{getReceiptTypeLabel(receipt.type)}</td>
                      <td className="border-b border-line p-2">{getReceiptMethodLabel(receipt.method)}</td>
                      <td className="border-b border-line p-2 text-right font-mono">
                        {receipt.type === 'REFUND' ? '-' : ''}
                        {formatPrice(receipt.amount)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <SignatureRow leftTitle="Khách hàng" rightTitle="Nhân viên bán hàng" />
          <p className="mt-4 text-center text-xs text-muted">Cảm ơn quý khách đã mua hàng tại cửa hàng!</p>
        </div>
      )}
    </div>
  )
}
