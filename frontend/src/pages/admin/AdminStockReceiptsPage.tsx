import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getReceiptStatusClass, getReceiptStatusLabel, getReceipts } from '../../api/receipts'
import { getSuppliers } from '../../api/suppliers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import Pagination from '../../components/admin/Pagination'
import type { StockReceiptSummary } from '../../types/receipt'
import type { Supplier } from '../../types/supplier'
import { formatDay } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'

const PAGE_SIZE = 20

export default function AdminStockReceiptsPage() {
  const [receipts, setReceipts] = useState<StockReceiptSummary[]>([])
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  const [status, setStatus] = useState<string>('')
  const [supplierId, setSupplierId] = useState<string>('')
  const [fromDate, setFromDate] = useState<string>('')
  const [toDate, setToDate] = useState<string>('')
  const [filterVersion, setFilterVersion] = useState<number>(0)

  useEffect(() => {
    async function loadSuppliers() {
      try {
        const data = await getSuppliers('', false)
        setSuppliers(data)
      } catch (err) {
        setSuppliers([])
      }
    }
    loadSuppliers()
  }, [])

  useEffect(() => {
    async function loadReceipts() {
      setLoading(true)
      try {
        const data = await getReceipts(status, supplierId, fromDate, toDate, page, PAGE_SIZE)
        setReceipts(data.items)
        setTotalPages(data.totalPages)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadReceipts()
  }, [page, filterVersion])

  function handleFilter(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function handleClear() {
    setStatus('')
    setSupplierId('')
    setFromDate('')
    setToDate('')
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Phiếu nhập kho</h1>
        <ButtonLink to="/admin/stock-receipts/new" variant="primary">
          Lập phiếu nhập
        </ButtonLink>
      </div>

      <form onSubmit={handleFilter} className="notch mb-4 grid gap-3 border border-line bg-card p-4 sm:grid-cols-2 lg:grid-cols-5">
        <div>
          <label htmlFor="receipt-status" className="mb-1 block text-sm font-semibold text-ink">
            Trạng thái
          </label>
          <select id="receipt-status" className="input-field" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="">Tất cả</option>
            <option value="DRAFT">Nháp</option>
            <option value="COMPLETED">Đã hoàn tất</option>
            <option value="CANCELLED">Đã hủy</option>
          </select>
        </div>
        <div>
          <label htmlFor="receipt-supplier" className="mb-1 block text-sm font-semibold text-ink">
            Nhà cung cấp
          </label>
          <select id="receipt-supplier" className="input-field" value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
            <option value="">Tất cả</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={String(supplier.id)}>
                {supplier.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="receipt-from" className="mb-1 block text-sm font-semibold text-ink">
            Từ ngày
          </label>
          <input id="receipt-from" type="date" className="input-field" value={fromDate} onChange={(event) => setFromDate(event.target.value)} />
        </div>
        <div>
          <label htmlFor="receipt-to" className="mb-1 block text-sm font-semibold text-ink">
            Đến ngày
          </label>
          <input id="receipt-to" type="date" className="input-field" value={toDate} onChange={(event) => setToDate(event.target.value)} />
        </div>
        <div className="flex items-end gap-2">
          <Button type="submit">Lọc</Button>
          <Button type="button" onClick={handleClear}>
            Xóa lọc
          </Button>
        </div>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && receipts.length === 0 && <p className="text-muted">Chưa có phiếu nhập nào.</p>}

      {receipts.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã phiếu</th>
                <th className="p-3">Ngày nhập</th>
                <th className="p-3">Nhà cung cấp</th>
                <th className="p-3">Tổng tiền nhập</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Người lập</th>
                <th className="p-3">Đơn hàng</th>
              </tr>
            </thead>
            <tbody>
              {receipts.map((receipt) => (
                <tr key={receipt.id} className="row-glow border-t border-line even:bg-soft/40">
                  <td className="p-3">
                    <Link to={'/admin/stock-receipts/' + receipt.id} className="font-mono font-semibold text-brand hover:underline">
                      {receipt.receiptCode}
                    </Link>
                  </td>
                  <td className="p-3">{formatDay(receipt.receivedDate)}</td>
                  <td className="p-3">{receipt.supplierName === null ? '-' : receipt.supplierName}</td>
                  <td className="p-3 font-mono">{formatPrice(receipt.totalCost)}</td>
                  <td className="p-3">
                    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getReceiptStatusClass(receipt.status)}>
                      {getReceiptStatusLabel(receipt.status)}
                    </span>
                  </td>
                  <td className="p-3 text-muted">{receipt.createdBy === null ? '' : receipt.createdBy}</td>
                  <td className="p-3 font-mono text-muted">{receipt.orderCode === null ? '' : receipt.orderCode}</td>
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
