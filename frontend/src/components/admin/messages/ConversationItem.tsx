import type { Conversation } from '../../../types/message'
import { getShortTime } from '../../../utils/chatTime'
import Avatar from './Avatar'

interface ConversationItemProps {
  conversation: Conversation
  selected: boolean
  onSelect: (userId: number) => void
}

export default function ConversationItem({ conversation, selected, onSelect }: ConversationItemProps) {
  const unread = conversation.unreadCount > 0

  let rowClass = 'row-glow flex w-full items-center gap-3 border-b border-line px-3 py-3 text-left'
  if (selected) {
    rowClass = 'flex w-full items-center gap-3 border-b border-line bg-accent/10 px-3 py-3 text-left shadow-[inset_3px_0_0_rgb(var(--color-accent))]'
  }
  let nameClass = 'truncate font-medium text-heading'
  let previewClass = 'truncate text-sm text-muted'
  let timeClass = 'shrink-0 font-mono text-xs text-muted'
  if (unread) {
    nameClass = 'truncate font-bold text-heading'
    previewClass = 'truncate text-sm font-semibold text-ink'
    timeClass = 'shrink-0 font-mono text-xs font-bold text-accent'
  }

  return (
    <li>
      <button type="button" className={rowClass} aria-current={selected} onClick={() => onSelect(conversation.userId)}>
        <Avatar name={conversation.userName} />
        <span className="min-w-0 flex-1">
          <span className="flex items-center justify-between gap-2">
            <span className={nameClass}>{conversation.userName}</span>
            <span className={timeClass}>{getShortTime(conversation.lastAt)}</span>
          </span>
          <span className="flex items-center justify-between gap-2">
            <span className={previewClass}>{conversation.lastMessage}</span>
            {unread && (
              <span className="shrink-0 rounded-full bg-hot px-2 py-0.5 text-xs font-bold text-on-fill">
                {conversation.unreadCount}
                <span className="sr-only"> tin chưa đọc</span>
              </span>
            )}
          </span>
        </span>
      </button>
    </li>
  )
}
