import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getWarranties } from '../../api/warranties'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import type { WarrantySummary } from '../../types/warranty'
import { formatDateTime, formatDay } from '../../utils/formatDate'
import { getErrorText } from '../../utils/errors'
import { canDoSales } from '../../utils/roles'
import {
  WARRANTY_STATUSES,
  getWarrantyBadgeClass,
  getWarrantyBadgeText,
  getWarrantyStatusClass,
  getWarrantyStatusLabel,
} from '../../utils/warrantyLabels'

const PAGE_SIZE = 12

function getTabClass(active: boolean): string {
  if (active) {
    return 'border-b-2 border-brand px-3 py-2 font-display text-sm font-semibold text-brand'
  }
  return 'border-b-2 border-transparent px-3 py-2 font-display text-sm text-muted hover:text-ink'
}

function getTotal(counts: Record<string, number>): number {
  let total = 0
  for (let i = 0; i < WARRANTY_STATUSES.length; i++) {
    const value = counts[WARRANTY_STATUSES[i]]
    if (value !== undefined) {
      total = total + value
    }
  }
  return total
}

export default function AdminWarrantiesPage() {
  const { user } = useAuth()
  const [tickets, setTickets] = useState<WarrantySummary[]>([])
  const [counts, setCounts] = useState<Record<string, number>>({})
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [status, setStatus] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [filterVersion, setFilterVersion] = useState<number>(0)

  let canCreate = false
  if (user !== null && canDoSales(user.role)) {
    canCreate = true
  }

  useEffect(() => {
    async function loadTickets() {
      setLoading(true)
      try {
        const data = await getWarranties(status, keyword, page, PAGE_SIZE)
        setTickets(data.items)
        setCounts(data.statusCounts)
        setTotalPages(data.totalPages)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadTickets()
  }, [page, filterVersion])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function handleTab(value: string) {
    setStatus(value)
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function getCount(value: string): number {
    const count = counts[value]
    if (count === undefined) {
      return 0
    }
    return count
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Bảo hành &amp; đổi trả</h1>
        {canCreate && (
          <ButtonLink to="/admin/warranties/new" variant="primary">
            Tiếp nhận bảo hành
          </ButtonLink>
        )}
      </div>

      <div role="tablist" aria-label="Trạng thái phiếu bảo hành" className="mb-4 flex flex-wrap gap-1 border-b border-line">
        <button type="button" role="tab" aria-selected={status === ''} className={getTabClass(status === '')} onClick={() => handleTab('')}>
          Tất cả ({getTotal(counts)})
        </button>
        {WARRANTY_STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            role="tab"
            aria-selected={status === value}
            className={getTabClass(status === value)}
            onClick={() => handleTab(value)}
          >
            {getWarrantyStatusLabel(value)} ({getCount(value)})
          </button>
        ))}
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <label htmlFor="warranty-keyword" className="mb-1 block text-sm font-semibold text-ink">
            Từ khóa
          </label>
          <input
            id="warranty-keyword"
            type="search"
            className="input-field"
            placeholder="Mã phiếu, tên khách, SĐT, sản phẩm, serial..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && tickets.length === 0 && <p className="text-muted">Chưa có phiếu bảo hành nào.</p>}

      {tickets.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã phiếu</th>
                <th className="p-3">Khách hàng</th>
                <th className="p-3">Sản phẩm</th>
                <th className="p-3">Hạn BH</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Gửi hãng</th>
                <th className="p-3">Ngày nhận</th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id} className={ticket.overdue ? 'border-t border-line bg-danger/10' : 'row-glow border-t border-line even:bg-soft/40'}>
                  <td className="p-3">
                    <Link to={'/admin/warranties/' + ticket.id} className="font-mono font-semibold text-brand hover:underline">
                      {ticket.code}
                    </Link>
                  </td>
                  <td className="p-3">
                    <p className="font-semibold text-heading">{ticket.customerName}</p>
                    <p className="font-mono text-xs text-muted">{ticket.customerPhone}</p>
                  </td>
                  <td className="p-3">
                    <p className="text-heading">{ticket.productName}</p>
                    {ticket.serialNumber !== null && <p className="font-mono text-xs text-muted">SN: {ticket.serialNumber}</p>}
                  </td>
                  <td className="p-3">
                    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 text-xs font-semibold ' + getWarrantyBadgeClass(ticket.inWarranty)}>
                      {getWarrantyBadgeText(ticket.inWarranty)}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getWarrantyStatusClass(ticket.status)}>
                      {getWarrantyStatusLabel(ticket.status)}
                    </span>
                  </td>
                  <td className="p-3">
                    {ticket.supplierName !== null && <p>{ticket.supplierName}</p>}
                    {ticket.expectedReturnDate !== null && (
                      <p className={ticket.overdue ? 'text-xs font-semibold text-danger' : 'text-xs text-muted'}>
                        Hẹn trả: {formatDay(ticket.expectedReturnDate)}
                        {ticket.overdue && ' (quá hạn)'}
                      </p>
                    )}
                  </td>
                  <td className="p-3 text-muted">{formatDateTime(ticket.receivedAt)}</td>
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
