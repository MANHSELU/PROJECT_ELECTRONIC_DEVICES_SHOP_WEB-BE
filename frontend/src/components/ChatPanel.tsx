import { useEffect, useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import type { ChatMessage } from '../types/message'
import { formatDateTime } from '../utils/orderLabels'
import Alert from './Alert'
import Button from './Button'

interface ChatPanelProps {
  messages: ChatMessage[]
  loading: boolean
  error: string
  // Gửi tin; trả về true nếu gửi thành công (để xóa ô nhập)
  onSend: (content: string) => Promise<boolean>
}

// Khung chat dùng chung cho khách và admin
export default function ChatPanel({ messages, loading, error, onSend }: ChatPanelProps) {
  const [text, setText] = useState<string>('')
  const [sending, setSending] = useState<boolean>(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

  // Tự cuộn xuống cuối khi số tin nhắn thay đổi
  useEffect(() => {
    if (bottomRef.current !== null) {
      bottomRef.current.scrollIntoView({ block: 'end' })
    }
  }, [messages.length])

  async function submit() {
    const content = text.trim()
    if (content === '' || sending) {
      return
    }
    setSending(true)
    const ok = await onSend(content)
    if (ok) {
      setText('')
    }
    setSending(false)
  }

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    submit()
  }

  // Enter để gửi, Shift+Enter xuống dòng
  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className="flex h-full min-h-[400px] flex-col rounded border border-slate-200 bg-white">
      <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {loading && <p className="text-muted">Đang tải tin nhắn...</p>}
        {!loading && messages.length === 0 && error === '' && (
          <p className="text-muted">Chưa có tin nhắn nào. Hãy gửi tin đầu tiên.</p>
        )}
        {messages.map((message) => {
          let rowClass = 'flex justify-start'
          let bubbleClass = 'bg-slate-100 text-ink'
          if (message.fromMe) {
            rowClass = 'flex justify-end'
            bubbleClass = 'bg-navy text-white'
          }
          return (
            <div key={message.id} className={rowClass}>
              <div className={'max-w-[80%] rounded px-3 py-2 ' + bubbleClass}>
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                <p className="mt-1 font-mono text-xs opacity-80">{formatDateTime(message.createdAt)}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-slate-200 p-3">
        {error !== '' && <Alert type="error" text={error} />}
        <label htmlFor="chat-input" className="sr-only">
          Nội dung tin nhắn
        </label>
        <div className="flex gap-2">
          <textarea
            id="chat-input"
            value={text}
            onChange={(event) => setText(event.target.value)}
            onKeyDown={handleKeyDown}
            maxLength={1000}
            rows={2}
            placeholder="Nhập tin nhắn (Enter để gửi)"
            className="flex-1 rounded border border-slate-300 px-3 py-2"
          />
          <Button type="submit" variant="primary" disabled={sending || text.trim() === ''}>
            Gửi
          </Button>
        </div>
      </form>
    </div>
  )
}
