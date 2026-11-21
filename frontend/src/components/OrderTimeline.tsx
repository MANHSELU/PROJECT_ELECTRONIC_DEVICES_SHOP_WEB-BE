import type { OrderHistory } from '../types/order'
import { formatDateTime, statusLabel } from '../utils/orderLabels'

export default function OrderTimeline({ history }: { history: OrderHistory[] }) {
  if (history.length === 0) {
    return <p className="text-sm text-muted">Chưa có lịch sử trạng thái.</p>
  }
  return (
    <ol className="space-y-4 border-l-2 border-line-strong pl-5">
      {history.map((item, index) => {
        let dotClass = 'bg-line-strong'
        if (index === history.length - 1) {
          dotClass = 'bg-accent shadow-[0_0_10px_rgb(var(--color-glow)/0.9)]'
        }
        return (
          <li key={index} className="relative">
            <span
              className={'absolute -left-[27px] top-1.5 h-3 w-3 rounded-full border-2 border-card ' + dotClass}
              aria-hidden="true"
            />
            <p className="font-semibold text-heading">{statusLabel(item.toStatus)}</p>
            <p className="font-mono text-xs text-muted">{formatDateTime(item.changedAt)}</p>
            {item.note && <p className="text-sm text-muted">{item.note}</p>}
          </li>
        )
      })}
    </ol>
  )
}
