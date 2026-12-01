import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../Button'

interface FinishJobDialogProps {
  orderCode: string
  saving: boolean
  onClose: () => void
  onSubmit: (note: string) => void
}

export default function FinishJobDialog({ orderCode, saving, onClose, onSubmit }: FinishJobDialogProps) {
  const [note, setNote] = useState<string>('')
  const [error, setError] = useState<string>('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (note.trim() === '') {
      setError('Phải ghi chú kết quả lắp ráp và test máy')
      return
    }
    setError('')
    onSubmit(note.trim())
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="finish-job-title"
        className="notch w-full max-w-md border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="finish-job-title" className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-heading">
          Hoàn tất lắp ráp
        </h2>
        <p className="mb-4 font-mono text-sm text-muted">{orderCode}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="finish-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Ghi chú (bắt buộc)
            </label>
            <textarea
              id="finish-note"
              rows={4}
              className="input-field"
              placeholder="Ví dụ: đã lắp, test 30 phút ổn định, nhiệt độ CPU 65 độ..."
              value={note}
              onChange={(event) => setNote(event.target.value)}
            />
            {error !== '' && <p className="mt-1 text-sm text-danger">{error}</p>}
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Hoàn tất'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
