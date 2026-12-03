import { useState } from 'react'
import type { FormEvent } from 'react'
import { addCustomerNote, updateCustomerNote } from '../../api/customers'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { CustomerNote } from '../../types/customer'
import { getTodayText } from '../../utils/customerLinks'
import { getErrorText } from '../../utils/errors'
import { canDoSales } from '../../utils/roles'
import { formatDateTime, formatDay } from '../../utils/formatDate'
import Alert from '../Alert'
import Button from '../Button'

interface CustomerNotesPanelProps {
  customerKey: string
  notes: CustomerNote[]
  onChanged: (notes: CustomerNote[]) => void
}

function getFollowUpClass(note: CustomerNote): string {
  if (note.done || note.followUpDate === null) {
    return 'text-muted'
  }
  if (note.followUpDate <= getTodayText()) {
    return 'text-warning'
  }
  return 'text-info'
}

export default function CustomerNotesPanel({ customerKey, notes, onChanged }: CustomerNotesPanelProps) {
  const { user } = useAuth()
  const { showToast } = useToast()
  const [content, setContent] = useState<string>('')
  const [followUpDate, setFollowUpDate] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const canWrite = user !== null && canDoSales(user.role)

  function canTick(note: CustomerNote): boolean {
    if (user === null) {
      return false
    }
    return note.createdByEmail === user.email
  }

  async function handleAdd(event: FormEvent) {
    event.preventDefault()
    if (content.trim() === '') {
      setError('Hãy nhập nội dung ghi chú')
      return
    }
    setBusy(true)
    try {
      let dateValue: string | null = null
      if (followUpDate !== '') {
        dateValue = followUpDate
      }
      const saved = await addCustomerNote(customerKey, { content: content.trim(), followUpDate: dateValue })
      const nextNotes: CustomerNote[] = [saved]
      for (let i = 0; i < notes.length; i++) {
        nextNotes.push(notes[i])
      }
      onChanged(nextNotes)
      setContent('')
      setFollowUpDate('')
      setError('')
      showToast('success', 'Đã thêm ghi chú chăm sóc')
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleToggle(note: CustomerNote) {
    try {
      const saved = await updateCustomerNote(note.id, !note.done)
      const nextNotes: CustomerNote[] = []
      for (let i = 0; i < notes.length; i++) {
        if (notes[i].id === saved.id) {
          nextNotes.push(saved)
        } else {
          nextNotes.push(notes[i])
        }
      }
      onChanged(nextNotes)
    } catch (err) {
      showToast('error', getErrorText(err))
    }
  }

  return (
    <div>
      {canWrite && (
        <form onSubmit={handleAdd} className="notch mb-4 grid gap-3 border border-line bg-soft/40 p-4 md:grid-cols-[1fr_auto_auto] md:items-end">
          <div>
            <label htmlFor="note-content" className="mb-1 block text-sm font-semibold text-ink">
              Ghi chú chăm sóc
            </label>
            <textarea
              id="note-content"
              className="input-field min-h-[4rem]"
              maxLength={2000}
              placeholder="Ví dụ: khách hỏi thêm RTX 4070, hẹn báo giá lại"
              value={content}
              onChange={(event) => setContent(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="note-follow-up" className="mb-1 block text-sm font-semibold text-ink">
              Hẹn gọi lại
            </label>
            <input
              id="note-follow-up"
              type="date"
              className="input-field"
              value={followUpDate}
              onChange={(event) => setFollowUpDate(event.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={busy}>
            {busy ? 'Đang lưu...' : 'Thêm ghi chú'}
          </Button>
        </form>
      )}

      {error !== '' && <Alert type="error" text={error} />}
      {notes.length === 0 && <p className="py-6 text-center text-muted">Chưa có ghi chú chăm sóc nào.</p>}

      <ul className="space-y-2">
        {notes.map((note) => (
          <li key={note.id} className="notch-sm flex items-start gap-3 border border-line bg-card p-3">
            {canWrite && (
              <input
                type="checkbox"
                className="mt-1 h-4 w-4"
                aria-label="Đã xong"
                checked={note.done}
                disabled={!canTick(note)}
                onChange={() => handleToggle(note)}
              />
            )}
            <div className="flex-1">
              <p className={note.done ? 'whitespace-pre-line text-muted line-through' : 'whitespace-pre-line text-heading'}>{note.content}</p>
              <p className="mt-1 text-xs text-muted">
                {note.createdByName === null ? '' : note.createdByName + ' · '}
                {formatDateTime(note.createdAt)}
                {note.followUpDate !== null && (
                  <span className={'ml-2 font-semibold ' + getFollowUpClass(note)}>Hẹn gọi lại: {formatDay(note.followUpDate)}</span>
                )}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </div>
  )
}
