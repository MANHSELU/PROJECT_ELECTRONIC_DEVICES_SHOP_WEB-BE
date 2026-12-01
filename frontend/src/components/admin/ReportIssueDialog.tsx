import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../Button'
import type { AssemblyJobLine, ReportIssueRequest } from '../../types/assembly'

interface ReportIssueDialogProps {
  orderCode: string
  lines: AssemblyJobLine[]
  saving: boolean
  onClose: () => void
  onSubmit: (data: ReportIssueRequest) => void
}

export default function ReportIssueDialog({ orderCode, lines, saving, onClose, onSubmit }: ReportIssueDialogProps) {
  let firstLineId = ''
  if (lines.length > 0) {
    firstLineId = String(lines[0].orderDetailId)
  }
  const [lineId, setLineId] = useState<string>(firstLineId)
  const [quantity, setQuantity] = useState<string>('1')
  const [note, setNote] = useState<string>('')
  const [error, setError] = useState<string>('')

  function findLine(): AssemblyJobLine | null {
    for (let i = 0; i < lines.length; i++) {
      if (String(lines[i].orderDetailId) === lineId) {
        return lines[i]
      }
    }
    return null
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const line = findLine()
    if (line === null) {
      setError('Hãy chọn linh kiện bị lỗi')
      return
    }
    const amount = Number(quantity)
    if (!Number.isInteger(amount) || amount < 1 || amount > line.quantity) {
      setError('Số lượng phải từ 1 đến ' + line.quantity)
      return
    }
    if (note.trim() === '') {
      setError('Phải ghi chú lỗi của linh kiện')
      return
    }
    setError('')
    onSubmit({ orderDetailId: line.orderDetailId, quantity: amount, note: note.trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="report-issue-title"
        className="notch w-full max-w-md border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="report-issue-title" className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-heading">
          Báo lỗi linh kiện
        </h2>
        <p className="mb-4 font-mono text-sm text-muted">{orderCode}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="issue-line" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Linh kiện
            </label>
            <select id="issue-line" className="input-field" value={lineId} onChange={(event) => setLineId(event.target.value)}>
              {lines.map((line) => (
                <option key={line.orderDetailId} value={String(line.orderDetailId)}>
                  {line.name + ' (x' + line.quantity + ')'}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label htmlFor="issue-quantity" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Số lượng lỗi
            </label>
            <input
              id="issue-quantity"
              type="number"
              min="1"
              className="input-field w-28 font-mono"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="issue-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Ghi chú (bắt buộc)
            </label>
            <textarea id="issue-note" rows={3} className="input-field" value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          {error !== '' && <p className="text-sm text-danger">{error}</p>}
          <p className="text-xs text-muted">Đơn sẽ chuyển về "Chờ hàng về", hệ thống tạo việc đặt hàng thay thế. Bạn vẫn được giữ việc này.</p>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Đang gửi...' : 'Gửi báo lỗi'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
