import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getReceipt } from '../api/cashReceipts'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PrintSheetHeader from '../components/admin/PrintSheetHeader'
import SignatureRow from '../components/admin/SignatureRow'
import type { PaymentReceipt } from '../types/cash'
import { getReceiptMethodLabel, getReceiptTitle, getReceiptTypeLabel } from '../utils/cashLabels'
import { formatDateTime } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'
import { getErrorText } from '../utils/errors'

export default function ReceiptPrintPage() {
  const params = useParams()
  const receiptId = Number(params.id)
  const [receipt, setReceipt] = useState<PaymentReceipt | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadReceipt() {
      setLoading(true)
      try {
        const data = await getReceipt(receiptId)
        setReceipt(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadReceipt()
  }, [receiptId])

  let backPath = '/admin/receipts'
  if (receipt !== null) {
    backPath = '/admin/orders/' + receipt.orderId
  }
  let payerTitle = 'Người nộp tiền'
  if (receipt !== null && receipt.type === 'REFUND') {
    payerTitle = 'Người nhận tiền'
  }

  return (
    <div className="min-h-screen bg-page p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={backPath} className="text-sm text-brand hover:underline">
          ← Quay lại
        </Link>
        <Button type="button" variant="primary" onClick={() => window.print()} disabled={receipt === null}>
          In phiếu
        </Button>
      </div>
      {loading && <p className="text-center text-muted">Đang tải...</p>}
      {error !== '' && (
        <div className="mx-auto max-w-[210mm]">
          <Alert type="error" text={error} />
        </div>
      )}
      {receipt !== null && (
        <div className="print-sheet notch mx-auto w-full max-w-[210mm] border border-line bg-card p-6 text-ink md:p-10">
          <PrintSheetHeader title={getReceiptTitle(receipt)} code={receipt.code} dateText={'Ngày lập: ' + formatDateTime(receipt.createdAt)} />
          {receipt.cancelled && (
            <p className="mb-4 border border-danger p-2 text-center font-display font-bold uppercase text-danger">
              Phiếu đã hủy: {receipt.cancelReason}
            </p>
          )}
          <dl className="space-y-2 text-sm">
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Khách hàng:</dt>
              <dd className="font-semibold text-heading">{receipt.customerName}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Số điện thoại:</dt>
              <dd className="font-mono">{receipt.customerPhone}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Đơn hàng:</dt>
              <dd className="font-mono">{receipt.orderCode}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Nội dung:</dt>
              <dd>{getReceiptTypeLabel(receipt.type)}{receipt.note ? ' - ' + receipt.note : ''}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Hình thức:</dt>
              <dd>{getReceiptMethodLabel(receipt.method)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Số tiền:</dt>
              <dd className="font-display text-xl font-bold text-brand">{formatPrice(receipt.amount)}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="w-40 text-muted">Người lập phiếu:</dt>
              <dd>{receipt.createdByName}</dd>
            </div>
          </dl>
          <SignatureRow leftTitle={payerTitle} rightTitle="Người lập phiếu" />
        </div>
      )}
    </div>
  )
}
