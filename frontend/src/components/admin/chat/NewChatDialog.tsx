import { useEffect, useState } from 'react'
import { createChatGroup, getChatStaff, openDirectChat } from '../../../api/staffChat'
import type { StaffChatRoom, StaffUser } from '../../../types/staffChat'
import { getErrorText } from '../../../utils/errors'
import { checkRequiredText } from '../../../utils/validation'
import { getRoleLabel } from '../../../utils/roles'
import Alert from '../../Alert'
import Button from '../../Button'
import FieldError from '../../FieldError'

interface NewChatDialogProps {
  onClose: () => void
  onOpened: (room: StaffChatRoom) => void
}

export default function NewChatDialog({ onClose, onOpened }: NewChatDialogProps) {
  const [mode, setMode] = useState<'DIRECT' | 'GROUP'>('DIRECT')
  const [staff, setStaff] = useState<StaffUser[]>([])
  const [selectedIds, setSelectedIds] = useState<number[]>([])
  const [groupName, setGroupName] = useState<string>('')
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  useEffect(() => {
    async function load() {
      try {
        setStaff(await getChatStaff())
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    load()
  }, [])

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  async function handleDirect(userId: number) {
    setBusy(true)
    try {
      const room = await openDirectChat(userId)
      onOpened(room)
    } catch (err) {
      setError(getErrorText(err))
      setBusy(false)
    }
  }

  function toggle(userId: number) {
    if (selectedIds.includes(userId)) {
      const rest: number[] = []
      for (let i = 0; i < selectedIds.length; i++) {
        if (selectedIds[i] !== userId) {
          rest.push(selectedIds[i])
        }
      }
      setSelectedIds(rest)
    } else {
      setSelectedIds([...selectedIds, userId])
    }
  }

  const nameError = checkRequiredText(groupName, 'Tên nhóm', 2, 100)
  let memberError = ''
  if (selectedIds.length === 0) {
    memberError = 'Chọn ít nhất 1 thành viên'
  }

  async function handleCreateGroup() {
    setShowErrors(true)
    if (nameError !== '' || memberError !== '') {
      return
    }
    setBusy(true)
    try {
      const room = await createChatGroup(groupName.trim(), selectedIds)
      onOpened(room)
    } catch (err) {
      setError(getErrorText(err))
      setBusy(false)
    }
  }

  let directClass = 'btn btn-secondary flex-1'
  let groupClass = 'btn btn-secondary flex-1'
  if (mode === 'DIRECT') {
    directClass = 'btn btn-primary flex-1'
  } else {
    groupClass = 'btn btn-primary flex-1'
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="new-chat-title"
        className="notch flex max-h-[85vh] w-full max-w-md flex-col border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="new-chat-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            Chat mới
          </h2>
          <button type="button" className="px-2 text-xl text-muted hover:text-heading" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </div>
        <div className="mb-3 flex gap-2">
          <button type="button" className={directClass} onClick={() => setMode('DIRECT')}>
            Chat 1-1
          </button>
          <button type="button" className={groupClass} onClick={() => setMode('GROUP')}>
            Tạo nhóm
          </button>
        </div>
        {error !== '' && <Alert type="error" text={error} />}
        {mode === 'GROUP' && (
          <div className="mb-3">
            <label htmlFor="group-name" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Tên nhóm *
            </label>
            <input
              id="group-name"
              className="input-field"
              maxLength={100}
              value={groupName}
              onChange={(event) => setGroupName(event.target.value)}
            />
            <FieldError text={showErrors || groupName !== '' ? nameError : ''} />
          </div>
        )}
        <p className="mb-1 text-sm text-muted">{mode === 'DIRECT' ? 'Chọn một đồng nghiệp để nhắn:' : 'Chọn thành viên:'}</p>
        <ul className="min-h-0 flex-1 overflow-y-auto border border-line">
          {staff.length === 0 && <li className="p-3 text-sm text-muted">Chưa có nhân viên nào khác.</li>}
          {staff.map((person) => (
            <li key={person.id} className="border-b border-line">
              {mode === 'DIRECT' && (
                <button
                  type="button"
                  className="flex w-full items-center justify-between gap-2 px-3 py-2 text-left hover:bg-soft"
                  disabled={busy}
                  onClick={() => handleDirect(person.id)}
                >
                  <span className="font-semibold text-heading">{person.name}</span>
                  <span className="text-xs text-muted">{getRoleLabel(person.role)}</span>
                </button>
              )}
              {mode === 'GROUP' && (
                <label className="flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-soft">
                  <input type="checkbox" checked={selectedIds.includes(person.id)} onChange={() => toggle(person.id)} />
                  <span className="flex-1 font-semibold text-heading">{person.name}</span>
                  <span className="text-xs text-muted">{getRoleLabel(person.role)}</span>
                </label>
              )}
            </li>
          ))}
        </ul>
        {mode === 'GROUP' && (
          <div>
            <FieldError text={showErrors ? memberError : ''} />
            <div className="mt-3 flex justify-end gap-2">
              <Button type="button" onClick={onClose}>
                Hủy
              </Button>
              <Button type="button" variant="primary" onClick={handleCreateGroup} disabled={busy}>
                {busy ? 'Đang tạo...' : 'Tạo nhóm (' + selectedIds.length + ')'}
              </Button>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
