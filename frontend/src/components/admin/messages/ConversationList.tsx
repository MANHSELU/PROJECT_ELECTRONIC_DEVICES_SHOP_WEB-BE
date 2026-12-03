import { useState } from 'react'
import type { Conversation } from '../../../types/message'
import ConversationItem from './ConversationItem'

interface ConversationListProps {
  conversations: Conversation[]
  loading: boolean
  selectedId: number | null
  onSelect: (userId: number) => void
}

function filterConversations(conversations: Conversation[], keyword: string): Conversation[] {
  const text = keyword.trim().toLowerCase()
  if (text === '') {
    return conversations
  }
  const result: Conversation[] = []
  for (const item of conversations) {
    const name = item.userName.toLowerCase()
    const email = (item.email || '').toLowerCase()
    if (name.includes(text) || email.includes(text)) {
      result.push(item)
    }
  }
  return result
}

export default function ConversationList({ conversations, loading, selectedId, onSelect }: ConversationListProps) {
  const [keyword, setKeyword] = useState<string>('')
  const shown = filterConversations(conversations, keyword)

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div className="border-b border-line p-3">
        <label htmlFor="conversation-search" className="sr-only">
          Tìm cuộc trò chuyện
        </label>
        <input
          id="conversation-search"
          type="search"
          className="input-field"
          placeholder="Tìm theo tên hoặc email"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
      </div>
      <ul className="min-h-0 flex-1 overflow-y-auto">
        {loading && <li className="p-4 text-muted">Đang tải...</li>}
        {!loading && conversations.length === 0 && <li className="p-4 text-muted">Chưa có cuộc trò chuyện nào.</li>}
        {!loading && conversations.length > 0 && shown.length === 0 && <li className="p-4 text-muted">Không tìm thấy khách phù hợp.</li>}
        {shown.map((item) => (
          <ConversationItem key={item.userId} conversation={item} selected={item.userId === selectedId} onSelect={onSelect} />
        ))}
      </ul>
    </div>
  )
}
