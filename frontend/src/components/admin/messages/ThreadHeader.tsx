import { Link } from 'react-router-dom'
import type { Conversation } from '../../../types/message'
import Avatar from './Avatar'

interface ThreadHeaderProps {
  conversation: Conversation
  onBack: () => void
}

export default function ThreadHeader({ conversation, onBack }: ThreadHeaderProps) {
  return (
    <div className="flex items-center gap-3 border-b border-line px-4 py-3">
      <button type="button" className="icon-button shrink-0 md:hidden" aria-label="Quay lại danh sách" onClick={onBack}>
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M15 6l-6 6 6 6" />
        </svg>
      </button>
      <Avatar name={conversation.userName} />
      <div className="min-w-0 flex-1">
        <h2 className="truncate font-display font-bold text-heading">{conversation.userName}</h2>
        {conversation.email && <p className="truncate text-sm text-muted">{conversation.email}</p>}
      </div>
      <Link to={'/admin/customers/u' + conversation.userId} className="btn btn-secondary shrink-0 text-sm">
        Xem hồ sơ
      </Link>
    </div>
  )
}
