import { useEffect, useState } from 'react'
import { setPageTitle } from '../hooks/usePageTitle'
import { Link, useParams } from 'react-router-dom'
import { ApiError } from '../api/client'
import { getPublicQuote } from '../api/quotes'
import Button from '../components/Button'
import ButtonLink from '../components/ButtonLink'
import QuoteSheet from '../components/QuoteSheet'
import { SHOP_HOTLINE, SHOP_HOTLINE_LINK, SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../config/shopInfo'
import type { PublicQuote } from '../types/quote'
import { getErrorText } from '../utils/errors'

export default function PublicQuotePage() {
  const params = useParams()
  const token = params.token ? params.token : ''
  const [quote, setQuote] = useState<PublicQuote | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [notFound, setNotFound] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadQuote() {
      setLoading(true)
      try {
        const data = await getPublicQuote(token)
        setQuote(data)
        setNotFound(false)
        setError('')
      } catch (err) {
        if (err instanceof ApiError && err.status === 404) {
          setNotFound(true)
        } else {
          setError(getErrorText(err))
        }
      }
      setLoading(false)
    }
    loadQuote()
  }, [token])

  useEffect(() => {
    if (quote !== null) {
      setPageTitle('Báo giá ' + quote.quoteCode)
    }
  }, [quote])

  return (
    <div className="min-h-screen bg-page text-ink print:bg-white">
      <header className="border-b border-line bg-card/80 print:hidden">
        <div className="mx-auto flex max-w-[210mm] flex-wrap items-center justify-between gap-2 px-4 py-3">
          <Link to="/" className="font-display text-xl font-bold uppercase tracking-widest">
            <span className="text-brand">{SHOP_NAME_FIRST}</span>
            <span className="text-heading">{SHOP_NAME_SECOND}</span>
          </Link>
          {quote !== null && (
            <Button type="button" variant="primary" onClick={() => window.print()}>
              In / Lưu PDF
            </Button>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-[230mm] p-4 print:p-0">
        {loading && <p className="py-10 text-center text-muted">Đang tải báo giá...</p>}

        {notFound && (
          <div className="notch mx-auto max-w-lg border border-line bg-card p-8 text-center">
            <p className="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">Không tìm thấy báo giá</p>
            <p className="mb-6 text-muted">
              Link báo giá không đúng hoặc báo giá chưa được gửi. Vui lòng liên hệ cửa hàng qua hotline{' '}
              <a href={SHOP_HOTLINE_LINK} className="font-mono text-brand hover:underline">
                {SHOP_HOTLINE}
              </a>
              .
            </p>
            <ButtonLink to="/products">Xem sản phẩm</ButtonLink>
          </div>
        )}

        {error !== '' && (
          <p role="alert" className="notch-sm mx-auto max-w-lg border border-danger bg-soft p-3 text-sm text-danger">
            {error}
          </p>
        )}

        {quote !== null && quote.expired && (
          <p role="status" className="notch-sm mx-auto mb-4 max-w-[210mm] border border-warning bg-soft p-3 text-sm font-semibold text-warning print:hidden">
            Đã hết hạn: báo giá này đã quá thời hạn hiệu lực. Giá có thể đã thay đổi, vui lòng liên hệ cửa hàng để được báo giá lại.
          </p>
        )}
        {quote !== null && quote.status === 'CANCELLED' && (
          <p role="status" className="notch-sm mx-auto mb-4 max-w-[210mm] border border-danger bg-soft p-3 text-sm font-semibold text-danger print:hidden">
            Báo giá này đã bị hủy.
          </p>
        )}

        {quote !== null && <QuoteSheet quote={quote} />}
      </main>
    </div>
  )
}
