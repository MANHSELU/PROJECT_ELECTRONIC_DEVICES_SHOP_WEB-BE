import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getQuoteStatusClass, getQuoteStatusLabel, getQuotes } from '../../api/quotes'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import type { QuoteSummary } from '../../types/quote'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import { canDoSales } from '../../utils/roles'

const PAGE_SIZE = 12

export default function AdminQuotesPage() {
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const [quotes, setQuotes] = useState<QuoteSummary[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [filterVersion, setFilterVersion] = useState<number>(0)

  useEffect(() => {
    async function loadQuotes() {
      setLoading(true)
      try {
        const data = await getQuotes(status, keyword, page, PAGE_SIZE)
        setQuotes(data.items)
        setTotalPages(data.totalPages)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadQuotes()
  }, [page, filterVersion])

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function handleStatusChange(value: string) {
    setStatus(value)
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Báo giá</h1>
        {canSell && (
          <ButtonLink to="/admin/quotes/new" variant="primary">
            Lập báo giá
          </ButtonLink>
        )}
      </div>

      <form onSubmit={handleFilter} className="mb-4 flex flex-wrap items-end gap-3">
        <div>
          <label htmlFor="quote-status" className="mb-1 block text-sm font-semibold text-ink">
            Trạng thái
          </label>
          <select id="quote-status" className="input-field" value={status} onChange={(event) => handleStatusChange(event.target.value)}>
            <option value="">Tất cả</option>
            <option value="DRAFT">Nháp</option>
            <option value="SENT">Đã gửi</option>
            <option value="ORDERED">Đã lên đơn</option>
            <option value="EXPIRED">Hết hạn</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
        <div className="min-w-[16rem] flex-1">
          <label htmlFor="quote-keyword" className="mb-1 block text-sm font-semibold text-ink">
            Từ khóa
          </label>
          <input
            id="quote-keyword"
            type="search"
            className="input-field"
            placeholder="Mã báo giá, tên hoặc SĐT khách..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && quotes.length === 0 && <p className="text-muted">Chưa có báo giá nào.</p>}

      {quotes.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã</th>
                <th className="p-3">Khách hàng</th>
                <th className="p-3">Tổng tiền</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Hạn báo giá</th>
                <th className="p-3">Người lập</th>
                <th className="p-3">Ngày tạo</th>
              </tr>
            </thead>
            <tbody>
              {quotes.map((quote) => (
                <tr key={quote.id} className="row-glow border-t border-line even:bg-soft/40">
                  <td className="p-3">
                    <Link to={'/admin/quotes/' + quote.id} className="font-mono font-semibold text-brand hover:underline">
                      {quote.quoteCode}
                    </Link>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold text-heading">{quote.customerName}</p>
                    {quote.customerPhone !== null && <p className="font-mono text-xs text-muted">{quote.customerPhone}</p>}
                  </td>
                  <td className="p-3 font-mono">{formatPrice(quote.subtotal)}</td>
                  <td className="p-3">
                    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getQuoteStatusClass(quote.status)}>
                      {getQuoteStatusLabel(quote.status)}
                    </span>
                  </td>
                  <td className="p-3">{quote.validUntil === null ? '' : formatDateTime(quote.validUntil)}</td>
                  <td className="p-3 text-muted">{quote.createdBy === null ? '' : quote.createdBy}</td>
                  <td className="p-3 text-muted">{formatDateTime(quote.createdAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  )
}
