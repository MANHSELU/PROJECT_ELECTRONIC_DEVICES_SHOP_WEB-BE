import type { OrderHistory } from '../types/order'
import { formatDateTime, statusLabel } from '../utils/orderLabels'

// Dòng thời gian trạng thái đơn hàng, lấy từ lịch sử đổi trạng thái
export default function OrderTimeline({ history }: { history: OrderHistory[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted">Chưa có lịch sử trạng thái.</p>
  }
  return (
    <ol className="space-y-3 border-l-2 border-line-strong pl-4">
      {history.map((item, index) => (
        <li key={index}>
          <p className="font-semibold text-heading">{statusLabel(item.toStatus)}</p>
          <p className="font-mono text-xs text-muted">{formatDateTime(item.changedAt)}</p>
          {item.note && <p className="text-sm text-muted">{item.note}</p>}
        </li>
      ))}
    </ol>
  )
}
