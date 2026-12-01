import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getShift } from '../../api/cashReceipts'
import Alert from '../../components/Alert'
import ShiftReceiptsTable from '../../components/admin/ShiftReceiptsTable'
import ShiftSummary from '../../components/admin/ShiftSummary'
import type { CashShift } from '../../types/cash'
import { getErrorText } from '../../utils/errors'

export default function AdminShiftDetailPage() {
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

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }
  if (shift === null) {
    return <Alert type="error" text={error !== '' ? error : 'Không tìm thấy ca'} />
  }

  let receipts = shift.receipts
  if (receipts === null) {
    receipts = []
  }

  return (
    <div className="space-y-6">
      <Link to="/admin/shifts" className="text-sm text-brand underline">
        &larr; Chốt ca
      </Link>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">
          Ca #{shift.id} {shift.status === 'OPEN' ? '(đang mở)' : '(đã chốt)'}
        </h1>
        {shift.status === 'CLOSED' && (
          <Link to={'/admin/shifts/' + shift.id + '/print'} className="btn btn-primary">
            In biên bản chốt ca
          </Link>
        )}
      </div>
      <section className="notch border border-line bg-card p-4">
        <ShiftSummary shift={shift} />
      </section>
      <section className="notch border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Phiếu trong ca</h2>
        <ShiftReceiptsTable receipts={receipts} showLinks={true} />
      </section>
    </div>
  )
}
