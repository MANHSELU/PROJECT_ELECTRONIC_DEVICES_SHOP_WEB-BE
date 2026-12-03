import { useEffect, useState } from 'react'
import { getMovementTypeLabel, getRefLabel, getStockMovements } from '../../api/stock'
import Alert from '../Alert'
import Pagination from './Pagination'
import { formatDateTime } from '../../utils/formatDate'
import type { StockMovementPage } from '../../types/stock'

interface StockMovementTableProps {
  productId: number
  reloadKey: number
}

const PAGE_SIZE = 12

function getChangeText(value: number): string {
  if (value > 0) {
    return '+' + value
  }
  return String(value)
}

function getChangeClass(value: number): string {
  if (value > 0) {
    return 'p-3 text-right font-mono font-semibold text-success'
  }
  return 'p-3 text-right font-mono font-semibold text-danger'
}

export default function StockMovementTable({ productId, reloadKey }: StockMovementTableProps) {
  const [page, setPage] = useState<number>(0)
  const [data, setData] = useState<StockMovementPage | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    setPage(0)
  }, [reloadKey])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getStockMovements(productId, page, PAGE_SIZE)
        setData(result)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được lịch sử kho')
      }
      setLoading(false)
    }
    load()
  }, [productId, page, reloadKey])

  return (
    <div>
      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && data !== null && data.items.length === 0 && <p className="text-muted">Chưa có thay đổi tồn kho nào.</p>}
      {data !== null && data.items.length > 0 && (
        <div className="notch overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft">
              <tr className="border-b border-line font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Thời gian</th>
                <th className="p-3">Loại</th>
                <th className="p-3 text-right">Thay đổi</th>
                <th className="p-3 text-right">Tồn sau</th>
                <th className="p-3">Lý do / chứng từ</th>
                <th className="p-3">Người thực hiện</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.id} className="row-glow border-b border-line even:bg-soft/40">
                  <td className="whitespace-nowrap p-3 font-mono text-xs">{formatDateTime(item.createdAt)}</td>
                  <td className="p-3">{getMovementTypeLabel(item.type)}</td>
                  <td className={getChangeClass(item.quantityChange)}>{getChangeText(item.quantityChange)}</td>
                  <td className="p-3 text-right font-mono">{item.quantityAfter}</td>
                  <td className="p-3">
                    {item.reason !== null && <span>{item.reason}</span>}
                    {getRefLabel(item.refType, item.refId) !== '' && (
                      <span className="block text-xs text-muted">{getRefLabel(item.refType, item.refId)}</span>
                    )}
                  </td>
                  <td className="p-3 text-xs">{item.createdBy !== null ? item.createdBy : 'Hệ thống'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {data !== null && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  )
}
