import type { StaffChatRoom } from '../../../types/staffChat'
import { getShortTime } from '../../../utils/chatTime'
import Avatar from '../messages/Avatar'

interface ChatRoomListProps {
  rooms: StaffChatRoom[]
  loading: boolean
  selectedId: number | null
  onSelect: (roomId: number) => void
  onNewChat: () => void
}

export default function ChatRoomList({ rooms, loading, selectedId, onSelect, onNewChat }: ChatRoomListProps) {
  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line p-3">
        <button type="button" className="btn btn-primary w-full" onClick={onNewChat}>
          + Chat mới / Tạo nhóm
        </button>
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {loading && <li className="p-4 text-muted">Đang tải...</li>}
        {!loading && rooms.length === 0 && <li className="p-4 text-muted">Chưa có cuộc trò chuyện nào. Bấm "Chat mới" để bắt đầu.</li>}
        {rooms.map((room) => {
          const unread = room.unreadCount > 0
          let rowClass = 'row-glow flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left'
          if (room.id === selectedId) {
            rowClass = 'flex w-full items-center gap-3 border-b border-line bg-accent/10 px-3 py-3 text-left shadow-[inset_3px_0_0_rgb(var(--color-accent))]'
          }
          let preview = room.lastMessage
          if (room.type === 'GROUP' && room.lastMessage !== '') {
            preview = room.lastSenderName + ': ' + room.lastMessage
          }
          if (room.lastMessage === '') {
            preview = 'Chưa có tin nhắn'
          }
          return (
            <li key={room.id}>
              <button type="button" className={rowClass} aria-current={room.id === selectedId} onClick={() => onSelect(room.id)}>
                <Avatar name={room.name} />
                <span className="min-w-0 flex-1">
                  <span className="flex items-center justify-between gap-2">
                    <span className={unread ? 'truncate font-bold text-heading' : 'truncate font-medium text-heading'}>
                      {room.type === 'GROUP' && <span className="mr-1 text-xs text-accent">[Nhóm]</span>}
                      {room.name}
                    </span>
                    <span className="shrink-0 font-mono text-xs text-muted">{getShortTime(room.lastAt)}</span>
                  </span>
                  <span className="flex items-center justify-between gap-2">
                    <span className={unread ? 'truncate text-sm font-semibold text-ink' : 'truncate text-sm text-muted'}>{preview}</span>
                    {unread && (
                      <span className="shrink-0 rounded-full bg-hot px-2 py-0.5 text-xs font-bold text-on-fill">
                        {room.unreadCount}
                        <span className="sr-only"> tin chưa đọc</span>
                      </span>
                    )}
                  </span>
                </span>
              </button>
            </li>
          )
        })}
      </ul>
    </div>
  )
}
