import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProcurements, markProcurementArrived, updateProcurement } from '../../api/procurements'
import { getSuppliers } from '../../api/suppliers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Pagination from '../../components/admin/Pagination'
import ProcurementRow from '../../components/admin/ProcurementRow'
import { useToast } from '../../context/ToastContext'
import type { Procurement, ProcurementPage, ProcurementUpdateRequest } from '../../types/procurement'
import type { Supplier } from '../../types/supplier'
import { getErrorText } from '../../utils/errors'

const PAGE_SIZE = 20

interface ArriveResult {
  orderCode: string
  name: string
  receiptId: number | null
  receiptCode: string | null
}

export default function AdminProcurementsPage() {
  const { showToast } = useToast()
  const [status, setStatus] = useState<string>('')
  const [supplierId, setSupplierId] = useState<string>('')
  const [page, setPage] = useState<number>(0)
  const [data, setData] = useState<ProcurementPage | null>(null)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)
  const [reloadCount, setReloadCount] = useState<number>(0)
  const [arriveResult, setArriveResult] = useState<ArriveResult | null>(null)

  useEffect(() => {
    async function loadSuppliers() {
      try {
        const result = await getSuppliers('', true)
        setSuppliers(result)
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    loadSuppliers()
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getProcurements(status, supplierId, page, PAGE_SIZE)
        setData(result)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    load()
  }, [status, supplierId, page, reloadCount])

  function replaceItem(updated: Procurement) {
    if (data === null) {
      return
    }
    const items: Procurement[] = []
    for (let i = 0; i < data.items.length; i++) {
      if (data.items[i].id === updated.id) {
        items.push(updated)
      } else {
        items.push(data.items[i])
      }
    }
    setData({ ...data, items: items })
  }

  async function handleSave(item: Procurement, request: ProcurementUpdateRequest) {
    setBusy(true)
    try {
      const updated = await updateProcurement(item.id, request)
      replaceItem(updated)
      showToast('success', 'Đã lưu việc đặt hàng ' + item.name)
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setBusy(false)
  }

  async function handleArrive(item: Procurement) {
    const ok = window.confirm('Xác nhận hàng "' + item.name + '" x' + item.quantity + ' của đơn ' + item.orderCode + ' đã về? Hệ thống sẽ tạo phiếu nhập kho.')
    if (!ok) {
      return
    }
    setBusy(true)
    try {
      const updated = await markProcurementArrived(item.id)
      setArriveResult({
        orderCode: updated.orderCode,
        name: updated.name,
        receiptId: updated.receiptId,
        receiptCode: updated.receiptCode,
      })
      setReloadCount(reloadCount + 1)
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setBusy(false)
  }

  function changeStatus(value: string) {
    setStatus(value)
    setPage(0)
  }

  function changeSupplier(value: string) {
    setSupplierId(value)
    setPage(0)
  }

  const isHistory = status === 'ARRIVED' || status === 'CANCELLED'

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Đặt hàng nhà cung cấp</h1>

      <div className="mb-4 flex flex-wrap items-end gap-2">
        <div>
          <label htmlFor="proc-status" className="mb-1 block text-sm font-semibold">
            Trạng thái
          </label>
          <select id="proc-status" className="input-field" value={status} onChange={(event) => changeStatus(event.target.value)}>
            <option value="">Chưa về (tất cả)</option>
            <option value="NEED_ORDER">Cần đặt</option>
            <option value="ASKED">Đã hỏi NCC</option>
            <option value="ORDERED">Đã đặt</option>
            <option value="ARRIVED">Lịch sử: đã về</option>
            <option value="CANCELLED">Lịch sử: đã hủy</option>
          </select>
        </div>
        <div>
          <label htmlFor="proc-supplier" className="mb-1 block text-sm font-semibold">
            Nhà cung cấp
          </label>
          <select id="proc-supplier" className="input-field" value={supplierId} onChange={(event) => changeSupplier(event.target.value)}>
            <option value="">Tất cả</option>
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={String(supplier.id)}>
                {supplier.name}
              </option>
            ))}
          </select>
        </div>
        <Button type="button" onClick={() => setReloadCount(reloadCount + 1)}>
          Tải lại
        </Button>
      </div>

      {arriveResult !== null && (
        <div role="status" className="notch mb-4 border border-success bg-soft p-4 text-sm">
          <p className="font-display font-semibold uppercase tracking-wide text-success">Đã nhập kho</p>
          <p className="mt-1 text-heading">
            {arriveResult.name} của đơn {arriveResult.orderCode} đã về.
            {arriveResult.receiptCode !== null && arriveResult.receiptId !== null && (
              <span>
                {' '}Phiếu nhập đã tạo:{' '}
                <Link to={'/admin/stock-receipts/' + arriveResult.receiptId} className="font-mono text-brand underline">
                  {arriveResult.receiptCode}
                </Link>
              </span>
            )}
          </p>
          <button type="button" className="mt-2 text-xs text-muted hover:text-heading" onClick={() => setArriveResult(null)}>
            Đóng
          </button>
        </div>
      )}

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && data !== null && data.items.length === 0 && (
        <p className="text-muted">{isHistory ? 'Không có việc đặt hàng nào.' : 'Không còn việc đặt hàng nào đang chờ.'}</p>
      )}

      {data !== null && data.items.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-2">Đơn</th>
                <th className="p-2">Món hàng</th>
                <th className="p-2 text-right">SL</th>
                <th className="p-2">Nhà cung cấp</th>
                <th className="p-2">Giá nhập</th>
                <th className="p-2">Ngày hẹn</th>
                <th className="p-2">Trạng thái</th>
                <th className="p-2">Ghi chú</th>
                <th className="p-2"></th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <ProcurementRow
                  key={item.id + '-' + item.status + '-' + item.updatedAt}
                  item={item}
                  suppliers={suppliers}
                  busy={busy}
                  onSave={handleSave}
                  onArrive={handleArrive}
                />
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data !== null && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  )
}
