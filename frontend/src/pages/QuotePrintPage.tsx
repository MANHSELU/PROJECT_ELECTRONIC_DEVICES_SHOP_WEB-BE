import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getQuote } from '../api/quotes'
import Alert from '../components/Alert'
import Button from '../components/Button'
import QuoteSheet from '../components/QuoteSheet'
import type { Quote } from '../types/quote'
import { getErrorText } from '../utils/errors'

export default function QuotePrintPage() {
  const params = useParams()
  const quoteId = Number(params.id)
  const [quote, setQuote] = useState<Quote | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadQuote() {
      setLoading(true)
      try {
        const data = await getQuote(quoteId)
        setQuote(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadQuote()
  }, [quoteId])

  return (
    <div className="min-h-screen bg-page p-4 print:bg-white print:p-0">
      <div className="mx-auto mb-4 flex max-w-[210mm] flex-wrap items-center justify-between gap-2 print:hidden">
        <Link to={'/admin/quotes/' + quoteId} className="text-sm text-brand hover:underline">
          ← Quay lại báo giá
        </Link>
        <Button type="button" variant="primary" onClick={() => window.print()} disabled={quote === null}>
          In báo giá
        </Button>
      </div>
      {loading && <p className="text-center text-muted">Đang tải...</p>}
      {error !== '' && (
        <div className="mx-auto max-w-[210mm]">
          <Alert type="error" text={error} />
        </div>
      )}
      {quote !== null && <QuoteSheet quote={quote} />}
    </div>
  )
}
