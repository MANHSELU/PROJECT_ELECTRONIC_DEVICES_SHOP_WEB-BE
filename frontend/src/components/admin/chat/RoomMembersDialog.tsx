import { useEffect, useState } from 'react'
import { addChatMembers, getChatStaff, leaveChatRoom, removeChatMember } from '../../../api/staffChat'
import type { StaffChatRoom, StaffUser } from '../../../types/staffChat'
import { getErrorText } from '../../../utils/errors'
import { getRoleLabel } from '../../../utils/roles'
import Alert from '../../Alert'
import Button from '../../Button'

interface RoomMembersDialogProps {
  room: StaffChatRoom
  onClose: () => void
  onChanged: (room: StaffChatRoom) => void
  onLeft: () => void
}

export default function RoomMembersDialog({ room, onClose, onChanged, onLeft }: RoomMembersDialogProps) {
  const [staff, setStaff] = useState<StaffUser[]>([])
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  useEffect(() => {
    async function load() {
      if (!room.canManage) {
        return
      }
      try {
        setStaff(await getChatStaff())
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    load()
  }, [room.canManage])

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

  async function handleRemove(userId: number) {
    setBusy(true)
    try {
      onChanged(await removeChatMember(room.id, userId))
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleAdd(userId: number) {
    setBusy(true)
    try {
      onChanged(await addChatMembers(room.id, [userId]))
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleLeave() {
    if (!window.confirm('Rời nhóm ' + room.name + '?')) {
      return
    }
    setBusy(true)
    try {
      await leaveChatRoom(room.id)
      onLeft()
    } catch (err) {
      setError(getErrorText(err))
      setBusy(false)
    }
  }

  const addable: StaffUser[] = []
  for (let i = 0; i < staff.length; i++) {
    let inRoom = false
    for (let j = 0; j < room.members.length; j++) {
      if (room.members[j].userId === staff[i].id) {
        inRoom = true
      }
    }
    if (!inRoom) {
      addable.push(staff[i])
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="members-title"
        className="notch flex max-h-[85vh] w-full max-w-md flex-col border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="members-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            Thành viên ({room.members.length})
          </h2>
          <button type="button" className="px-2 text-xl text-muted hover:text-heading" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </div>
        {error !== '' && <Alert type="error" text={error} />}
        <ul className="mb-3 min-h-0 flex-1 overflow-y-auto border border-line">
          {room.members.map((member) => (
            <li key={member.userId} className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
              <span>
                <span className="font-semibold text-heading">{member.name}</span>
                {member.userId === room.creatorId && <span className="ml-2 text-xs text-accent">Người tạo</span>}
                {member.userId === room.myId && <span className="ml-2 text-xs text-muted">(bạn)</span>}
                <span className="block text-xs text-muted">{getRoleLabel(member.role)}</span>
              </span>
              {room.canManage && member.userId !== room.myId && (
                <button type="button" className="text-sm text-danger hover:underline" disabled={busy} onClick={() => handleRemove(member.userId)}>
                  Bớt
                </button>
              )}
            </li>
          ))}
        </ul>
        {room.canManage && addable.length > 0 && (
          <div className="mb-3">
            <p className="mb-1 text-sm font-semibold text-heading">Thêm thành viên</p>
            <ul className="max-h-40 overflow-y-auto border border-line">
              {addable.map((person) => (
                <li key={person.id} className="flex items-center justify-between gap-2 border-b border-line px-3 py-2">
                  <span className="text-heading">{person.name}</span>
                  <button type="button" className="text-sm text-brand hover:underline" disabled={busy} onClick={() => handleAdd(person.id)}>
                    + Thêm
                  </button>
                </li>
              ))}
            </ul>
          </div>
        )}
        <div className="flex justify-between gap-2">
          {room.type === 'GROUP' && !room.canManage ? (
            <Button type="button" className="text-danger" onClick={handleLeave} disabled={busy}>
              Rời nhóm
            </Button>
          ) : (
            <span />
          )}
          <Button type="button" variant="primary" onClick={onClose}>
            Xong
          </Button>
        </div>
      </div>
    </div>
  )
}
