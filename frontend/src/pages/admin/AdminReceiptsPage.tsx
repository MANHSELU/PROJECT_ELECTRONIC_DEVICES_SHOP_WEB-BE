import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { cancelReceipt, getReceipts } from '../../api/cashReceipts'
import { getOverview } from '../../api/overview'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { PaymentReceipt, PaymentReceiptPage, ReceiptFilter } from '../../types/cash'
import type { StaffOption } from '../../types/overview'
import { getReceiptAmountClass, getReceiptMethodLabel, getReceiptTypeLabel } from '../../utils/cashLabels'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'

const PAGE_SIZE = 20

function emptyFilter(): ReceiptFilter {
  return { from: '', to: '', method: '', type: '', staffId: '', keyword: '' }
}

export default function AdminReceiptsPage() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const isAdmin = user !== null && user.role === 'ADMIN'
  const [result, setResult] = useState<PaymentReceiptPage | null>(null)
  const [staffOptions, setStaffOptions] = useState<StaffOption[]>([])
  const [filter, setFilter] = useState<ReceiptFilter>(emptyFilter())
  const [page, setPage] = useState<number>(0)
  const [version, setVersion] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadStaff() {
      try {
        const overview = await getOverview('7d', null)
        setStaffOptions(overview.staffOptions)
      } catch (err) {
        setStaffOptions([])
      }
    }
    loadStaff()
  }, [])

  useEffect(() => {
    async function loadReceipts() {
      setLoading(true)
      try {
        const data = await getReceipts(filter, page, PAGE_SIZE)
        setResult(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadReceipts()
  }, [page, version])

  function updateFilter(name: keyof ReceiptFilter, value: string) {
    const next: ReceiptFilter = { ...filter }
    next[name] = value
    setFilter(next)
  }

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setVersion(version + 1)
  }

  async function handleCancel(receipt: PaymentReceipt) {
    const reason = window.prompt('Lý do hủy phiếu ' + receipt.code + ':')
    if (reason === null) {
      return
    }
    if (reason.trim() === '') {
      showToast('error', 'Phải ghi lý do hủy phiếu')
      return
    }
    try {
      await cancelReceipt(receipt.id, reason.trim())
      showToast('success', 'Đã hủy phiếu ' + receipt.code)
      setVersion(version + 1)
    } catch (err) {
      showToast('error', getErrorText(err))
    }
  }

  let items: PaymentReceipt[] = []
  let totalPages = 0
  if (result !== null) {
    items = result.items
    totalPages = result.totalPages
  }

  return (
    <div className="space-y-6">
      <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Phiếu thu</h1>

      <form onSubmit={handleFilter} className="notch flex flex-wrap items-end gap-3 border border-line bg-card p-4">
        <div>
          <label htmlFor="receipt-from" className="mb-1 block text-sm font-semibold">Từ ngày</label>
          <input id="receipt-from" type="date" className="input-field" value={filter.from} onChange={(event) => updateFilter('from', event.target.value)} />
        </div>
        <div>
          <label htmlFor="receipt-to" className="mb-1 block text-sm font-semibold">Đến ngày</label>
          <input id="receipt-to" type="date" className="input-field" value={filter.to} onChange={(event) => updateFilter('to', event.target.value)} />
        </div>
        <div>
          <label htmlFor="receipt-method-filter" className="mb-1 block text-sm font-semibold">Hình thức</label>
          <select id="receipt-method-filter" className="input-field" value={filter.method} onChange={(event) => updateFilter('method', event.target.value)}>
            <option value="">Tất cả</option>
            <option value="CASH">Tiền mặt</option>
            <option value="BANK_TRANSFER">Chuyển khoản</option>
          </select>
        </div>
        <div>
          <label htmlFor="receipt-type-filter" className="mb-1 block text-sm font-semibold">Loại</label>
          <select id="receipt-type-filter" className="input-field" value={filter.type} onChange={(event) => updateFilter('type', event.target.value)}>
            <option value="">Tất cả</option>
            <option value="DEPOSIT">Tiền cọc</option>
            <option value="COLLECT">Thu tiền</option>
            <option value="REFUND">Hoàn tiền</option>
          </select>
        </div>
        <div>
          <label htmlFor="receipt-staff-filter" className="mb-1 block text-sm font-semibold">Nhân viên</label>
          <select id="receipt-staff-filter" className="input-field" value={filter.staffId} onChange={(event) => updateFilter('staffId', event.target.value)}>
            <option value="">Tất cả</option>
            {staffOptions.map((option) => (
              <option key={option.id} value={String(option.id)}>
                {option.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="receipt-keyword" className="mb-1 block text-sm font-semibold">Từ khóa</label>
          <input
            id="receipt-keyword"
            className="input-field"
            placeholder="Mã phiếu, mã đơn, tên, SĐT"
            value={filter.keyword}
            onChange={(event) => updateFilter('keyword', event.target.value)}
          />
        </div>
        <Button type="submit">Lọc</Button>
      </form>

      {result !== null && (
        <dl className="grid gap-2 text-sm sm:grid-cols-2 lg:grid-cols-5">
          <div className="notch-sm border border-line bg-card p-3">
            <dt className="text-muted">Thu tiền mặt</dt>
            <dd className="font-mono font-semibold text-success">{formatPrice(result.cashIn)}</dd>
          </div>
          <div className="notch-sm border border-line bg-card p-3">
            <dt className="text-muted">Chi tiền mặt</dt>
            <dd className="font-mono font-semibold text-danger">{formatPrice(result.cashOut)}</dd>
          </div>
          <div className="notch-sm border border-line bg-card p-3">
            <dt className="text-muted">Thu chuyển khoản</dt>
            <dd className="font-mono font-semibold text-success">{formatPrice(result.bankIn)}</dd>
          </div>
          <div className="notch-sm border border-line bg-card p-3">
            <dt className="text-muted">Hoàn chuyển khoản</dt>
            <dd className="font-mono font-semibold text-danger">{formatPrice(result.bankOut)}</dd>
          </div>
          <div className="notch-sm border border-line bg-card p-3">
            <dt className="text-muted">Số phiếu hợp lệ</dt>
            <dd className="font-mono font-semibold">{result.receiptCount}</dd>
          </div>
        </dl>
      )}

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && items.length === 0 && <p className="text-muted">Không có phiếu nào.</p>}
      {!loading && items.length > 0 && (
        <div className="notch overflow-x-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead>
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="px-2 py-2">Mã phiếu</th>
                <th className="px-2 py-2">Thời gian</th>
                <th className="px-2 py-2">Đơn hàng</th>
                <th className="px-2 py-2">Khách</th>
                <th className="px-2 py-2">Loại</th>
                <th className="px-2 py-2">Hình thức</th>
                <th className="px-2 py-2 text-right">Số tiền</th>
                <th className="px-2 py-2">Người lập</th>
                <th className="px-2 py-2"></th>
              </tr>
            </thead>
            <tbody>
              {items.map((receipt) => (
                <tr key={receipt.id} className="border-b border-line">
                  <td className="px-2 py-2 font-mono">{receipt.code}</td>
                  <td className="px-2 py-2 whitespace-nowrap">{formatDateTime(receipt.createdAt)}</td>
                  <td className="px-2 py-2 font-mono">
                    <Link to={'/admin/orders/' + receipt.orderId} className="text-brand hover:underline">
                      {receipt.orderCode}
                    </Link>
                  </td>
                  <td className="px-2 py-2">{receipt.customerName}</td>
                  <td className="px-2 py-2">{getReceiptTypeLabel(receipt.type)}</td>
                  <td className="px-2 py-2">{getReceiptMethodLabel(receipt.method)}</td>
                  <td className={'px-2 py-2 text-right ' + getReceiptAmountClass(receipt)}>{formatPrice(receipt.amount)}</td>
                  <td className="px-2 py-2">
                    {receipt.createdByName}
                    {receipt.cancelled && <span className="block text-xs text-danger">Đã hủy: {receipt.cancelReason}</span>}
                  </td>
                  <td className="px-2 py-2 whitespace-nowrap">
                    <Link to={'/admin/receipts/' + receipt.id + '/print'} className="mr-3 text-brand hover:underline">
                      In
                    </Link>
                    {isAdmin && !receipt.cancelled && (
                      <button type="button" className="text-danger hover:underline" onClick={() => handleCancel(receipt)}>
                        Hủy
                      </button>
                    )}
                  </td>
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
