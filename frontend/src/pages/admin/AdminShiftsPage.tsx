import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getShifts } from '../../api/cashReceipts'
import { getOverview } from '../../api/overview'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import CurrentShiftCard from '../../components/admin/CurrentShiftCard'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import type { CashShift } from '../../types/cash'
import type { StaffOption } from '../../types/overview'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import { formatSignedPrice } from '../../utils/cashLabels'
import { canDoSales } from '../../utils/roles'

const PAGE_SIZE = 20

function getDifferenceClass(shift: CashShift): string {
  if (shift.difference === null || shift.difference === 0) {
    return 'px-2 py-2 text-right font-mono'
  }
  if (shift.difference < 0) {
    return 'px-2 py-2 text-right font-mono text-danger'
  }
  return 'px-2 py-2 text-right font-mono text-warning'
}

export default function AdminShiftsPage() {
  const { user } = useAuth()
  const isAdmin = user !== null && user.role === 'ADMIN'
  const canSell = user !== null && canDoSales(user.role)
  const [shifts, setShifts] = useState<CashShift[]>([])
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [staffId, setStaffId] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')
  const [version, setVersion] = useState<number>(0)

  useEffect(() => {
    async function loadStaff() {
      if (!isAdmin) {
        return
      }
      try {
        const overview = await getOverview('7d', null)
        setStaffOptions(overview.staffOptions)
      } catch (err) {
        setStaffOptions([])
      }
    }
    loadStaff()
  }, [isAdmin])

  useEffect(() => {
    async function loadShifts() {
      setLoading(true)
      try {
        const data = await getShifts(staffId, fromDate, toDate, page, PAGE_SIZE)
        setShifts(data.items)
        setTotalPages(data.totalPages)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadShifts()
  }, [page, version])

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setVersion(version + 1)
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Chốt ca</h1>

      {canSell && <CurrentShiftCard onChanged={() => setVersion(version + 1)} />}

      <section className="notch border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Lịch sử ca</h2>
        <form onSubmit={handleFilter} className="mb-4 flex flex-wrap items-end gap-3">
          {isAdmin && (
            <div>
              <label htmlFor="shift-staff" className="mb-1 block text-sm font-semibold">
                Nhân viên
              </label>
              <select id="shift-staff" className="input-field" value={staffId} onChange={(event) => setStaffId(event.target.value)}>
                <option value="">Tất cả</option>
                {staffOptions.map((option) => (
                  <option key={option.id} value={String(option.id)}>
                    {option.name}
                  </option>
                ))}
              </select>
            </div>
          )}
          <div>
            <label htmlFor="shift-from" className="mb-1 block text-sm font-semibold">
              Từ ngày
            </label>
            <input id="shift-from" type="date" className="input-field" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
          </div>
          <div>
            <label htmlFor="shift-to" className="mb-1 block text-sm font-semibold">
              Đến ngày
            </label>
            <input id="shift-to" type="date" className="input-field" value={toDate} onChange={(event) => setToDate(event.target.value)} />
          </div>
          <Button type="submit">Lọc</Button>
        </form>

        {error !== '' && <Alert type="error" text={error} />}
        {loading && <p className="text-muted">Đang tải...</p>}
        {!loading && shifts.length === 0 && <p className="text-muted">Chưa có ca nào.</p>}
        {!loading && shifts.length > 0 && (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead>
                <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                  <th className="px-2 py-2">Nhân viên</th>
                  <th className="px-2 py-2">Mở ca</th>
                  <th className="px-2 py-2">Chốt ca</th>
                  <th className="px-2 py-2 text-right">Thu tiền mặt</th>
                  <th className="px-2 py-2 text-right">Chuyển khoản</th>
                  <th className="px-2 py-2 text-right">Dự kiến</th>
                  <th className="px-2 py-2 text-right">Đếm được</th>
                  <th className="px-2 py-2 text-right">Chênh lệch</th>
                  <th className="px-2 py-2"></th>
                </tr>
              </thead>
              <tbody>
                {shifts.map((shift) => (
                  <tr key={shift.id} className="border-b border-line">
                    <td className="px-2 py-2">{shift.staffName}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{formatDateTime(shift.openedAt)}</td>
                    <td className="px-2 py-2 whitespace-nowrap">{shift.closedAt === null ? 'Đang mở' : formatDateTime(shift.closedAt)}</td>
                    <td className="px-2 py-2 text-right font-mono">{formatPrice(shift.cashTotal)}</td>
                    <td className="px-2 py-2 text-right font-mono">{formatPrice(shift.bankTotal)}</td>
                    <td className="px-2 py-2 text-right font-mono">{formatPrice(shift.expectedCash)}</td>
                    <td className="px-2 py-2 text-right font-mono">{shift.countedCash === null ? '-' : formatPrice(shift.countedCash)}</td>
                    <td className={getDifferenceClass(shift)}>{shift.difference === null ? '-' : formatSignedPrice(shift.difference)}</td>
                    <td className="px-2 py-2">
                      <Link to={'/admin/shifts/' + shift.id} className="text-brand hover:underline">
                        Chi tiết
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <Pagination page={page} totalPages={totalPages} onChange={setPage} />
      </section>
    </div>
  )
}
