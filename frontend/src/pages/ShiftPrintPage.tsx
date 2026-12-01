import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getShift } from '../api/cashReceipts'
import Alert from '../components/Alert'
import Button from '../components/Button'
import PrintSheetHeader from '../components/admin/PrintSheetHeader'
import ShiftReceiptsTable from '../components/admin/ShiftReceiptsTable'
import ShiftSummary from '../components/admin/ShiftSummary'
import SignatureRow from '../components/admin/SignatureRow'
import type { CashShift, PaymentReceipt } from '../types/cash'
import { formatDateTime } from '../utils/formatDate'
import { getErrorText } from '../utils/errors'

export default function ShiftPrintPage() {
  const params = useParams()
  const shiftId = Number(params.id)
  const [shift, setShift] = useState<CashShift | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadShift() {
      setLoading(true)
      try {
        const data = await getShift(shiftId)
        setShift(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadShift()
  }, [shiftId])

  let dateText = ''
  let receipts: PaymentReceipt[] = []
  if (shift !== null) {
    dateText = 'Mở ca: ' + formatDateTime(shift.openedAt)
    if (shift.closedAt !== null) {
      dateText = 'Chốt lúc: ' + formatDateTime(shift.closedAt)
    }
    if (shift.receipts !== null) {
      receipts = shift.receipts
    }
  }

  return (
    <div className="min-h-screen bg-page p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={'/admin/shifts/' + shiftId} className="text-sm text-brand hover:underline">
          ← Quay lại ca làm việc
        </Link>
        <Button type="button" variant="primary" onClick={() => window.print()} disabled={shift === null}>
          In biên bản
        </Button>
      </div>
      {loading && <p className="text-center text-muted">Đang tải...</p>}
      {error !== '' && (
        <div className="mx-auto max-w-[210mm]">
          <Alert type="error" text={error} />
        </div>
      )}
      {shift !== null && (
        <div className="print-sheet notch mx-auto w-full max-w-[210mm] border border-line bg-card p-6 text-ink md:p-10">
          <PrintSheetHeader title="Biên bản chốt ca" code={'CA-' + shift.id} dateText={dateText} />
          <ShiftSummary shift={shift} />
          <h2 className="mb-2 mt-6 font-display text-sm font-semibold uppercase tracking-wide text-heading">Danh sách phiếu trong ca</h2>
          <ShiftReceiptsTable receipts={receipts} showLinks={false} />
          <SignatureRow leftTitle="Nhân viên giao ca" rightTitle="Quản lý nhận tiền" />
        </div>
      )}
    </div>
  )
}
