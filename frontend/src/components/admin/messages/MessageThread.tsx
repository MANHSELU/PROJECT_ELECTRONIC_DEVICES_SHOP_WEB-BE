import { useEffect, useRef } from 'react'
import type { ChatMessage } from '../../../types/message'
import { getDayKey, getDayLabel } from '../../../utils/chatTime'
import MessageBubble from './MessageBubble'

interface MessageThreadProps {
  messages: ChatMessage[]
  loading: boolean
}

export default function MessageThread({ messages, loading }: MessageThreadProps) {
  const boxRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (boxRef.current !== null) {
      boxRef.current.scrollTop = boxRef.current.scrollHeight
    }
  }, [messages.length])

  return (
    <div ref={boxRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto p-4" aria-live="polite">
      {loading && <p className="text-muted">Đang tải tin nhắn...</p>}
      {!loading && messages.length === 0 && <p className="text-muted">Chưa có tin nhắn nào.</p>}
      {messages.map((message, index) => {
        const showDay = index === 0 || getDayKey(messages[index - 1].createdAt) !== getDayKey(message.createdAt)
        return (
          <div key={message.id} className="space-y-3">
            {showDay && (
              <div className="flex items-center gap-3">
                <span className="h-px flex-1 bg-line" />
                <span className="font-display text-xs font-semibold uppercase tracking-wide text-muted">{getDayLabel(message.createdAt)}</span>
                <span className="h-px flex-1 bg-line" />
              </div>
            )}
            <MessageBubble message={message} />
          </div>
        )
      })}
    </div>
  )
}
