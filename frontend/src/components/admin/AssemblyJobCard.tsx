import { Link } from 'react-router-dom'
import type { AssemblyJob } from '../../types/assembly'
import { formatDateTime } from '../../utils/formatDate'
import { fulfillmentClass, fulfillmentLabel } from '../../utils/orderLabels'

interface AssemblyJobCardProps {
  job: AssemblyJob
  canWork: boolean
  isMine: boolean
  showOrderLink: boolean
  busy: boolean
  onClaim: (job: AssemblyJob) => void
  onStart: (job: AssemblyJob) => void
  onFinish: (job: AssemblyJob) => void
  onReport: (job: AssemblyJob) => void
}

export default function AssemblyJobCard({ job, canWork, isMine, showOrderLink, busy, onClaim, onStart, onFinish, onReport }: AssemblyJobCardProps) {
  const unassigned = job.assignedTechnicianName === null || job.assignedTechnicianName === ''
  const showClaim = canWork && unassigned && job.status === 'WAITING_ASSEMBLY'
  const showStart = canWork && isMine && job.status === 'WAITING_ASSEMBLY'
  const showFinish = canWork && isMine && job.status === 'ASSEMBLING'

  let borderClass = 'border-line'
  if (isMine) {
    borderClass = 'border-cyan-400/60'
  }

  return (
    <article className={'notch border bg-card p-3 ' + borderClass}>
      <div className="mb-2 flex items-start justify-between gap-2">
        <div>
          {showOrderLink && (
            <Link to={'/admin/orders/' + job.orderId} className="font-mono font-semibold text-brand underline">
              {job.orderCode}
            </Link>
          )}
          {!showOrderLink && <p className="font-mono font-semibold text-heading">{job.orderCode}</p>}
          {job.customerName !== null && <p className="text-sm text-heading">{job.customerName}</p>}
        </div>
        <p className="text-right text-xs text-muted">{formatDateTime(job.createdAt)}</p>
      </div>

      <ul className="mb-2 space-y-1 border-t border-line pt-2 text-sm">
        {job.lines.map((line) => (
          <li key={line.orderDetailId} className="flex items-start justify-between gap-2">
            <div>
              <span className="text-heading">{line.name}</span>
              <span className="ml-1 font-mono text-muted">x{line.quantity}</span>
              {line.spec !== null && line.spec !== '' && <p className="whitespace-pre-line text-xs text-muted">{line.spec}</p>}
            </div>
            {fulfillmentLabel(line.fulfillment) !== '' && (
              <span className={'notch-sm whitespace-nowrap border bg-soft px-1.5 py-0.5 text-xs ' + fulfillmentClass(line.fulfillment)}>
                {fulfillmentLabel(line.fulfillment)}
              </span>
            )}
          </li>
        ))}
      </ul>

      <p className="text-xs text-muted">
        Thợ: <span className="text-heading">{unassigned ? 'Chưa có người nhận' : job.assignedTechnicianName}</span>
        {isMine && <span className="ml-1 text-brand">(bạn)</span>}
      </p>
      {job.assemblyStartedAt !== null && <p className="text-xs text-muted">Bắt đầu: {formatDateTime(job.assemblyStartedAt)}</p>}
      {job.assemblyNote !== null && job.assemblyNote !== '' && (
        <p className="mt-1 whitespace-pre-line text-xs text-muted">Ghi chú: {job.assemblyNote}</p>
      )}

      {(showClaim || showStart || showFinish) && (
        <div className="mt-3 flex flex-wrap gap-2">
          {showClaim && (
            <button type="button" className="btn btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => onClaim(job)}>
              Nhận việc
            </button>
          )}
          {showStart && (
            <button type="button" className="btn btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => onStart(job)}>
              Bắt đầu
            </button>
          )}
          {showFinish && (
            <button type="button" className="btn btn-primary px-3 py-1 text-xs" disabled={busy} onClick={() => onFinish(job)}>
              Hoàn tất
            </button>
          )}
          {showFinish && (
            <button type="button" className="btn btn-secondary px-3 py-1 text-xs text-danger" disabled={busy} onClick={() => onReport(job)}>
              Báo lỗi linh kiện
            </button>
          )}
        </div>
      )}
    </article>
  )
}
