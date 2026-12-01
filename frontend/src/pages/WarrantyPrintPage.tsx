import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getWarranty } from '../api/warranties'
import Alert from '../components/Alert'
import Button from '../components/Button'
import WarrantySheet from '../components/WarrantySheet'
import type { WarrantyTicket } from '../types/warranty'
import { getErrorText } from '../utils/errors'

export default function WarrantyPrintPage() {
  const params = useParams()
  const ticketId = Number(params.id)
  const [ticket, setTicket] = useState<WarrantyTicket | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadTicket() {
      setLoading(true)
      try {
        const data = await getWarranty(ticketId)
        setTicket(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadTicket()
  }, [ticketId])

  return (
    <div className="min-h-screen bg-page p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={'/admin/warranties/' + ticketId} className="text-sm text-brand hover:underline">
          ← Quay lại phiếu bảo hành
        </Link>
        <Button type="button" variant="primary" onClick={() => window.print()} disabled={ticket === null}>
          In phiếu (2 liên)
        </Button>
      </div>
      {loading && <p className="text-center text-muted">Đang tải...</p>}
      {error !== '' && (
        <div className="mx-auto max-w-[210mm]">
          <Alert type="error" text={error} />
        </div>
      )}
      {ticket !== null && (
        <div className="space-y-4 print:space-y-0">
          <WarrantySheet ticket={ticket} copyLabel="Liên 1: Cửa hàng lưu" />
          <div className="mx-auto max-w-[210mm] border-t border-dashed border-line-strong print:my-6 print:border-black"></div>
          <WarrantySheet ticket={ticket} copyLabel="Liên 2: Giao khách hàng" />
        </div>
      )}
    </div>
  )
}
