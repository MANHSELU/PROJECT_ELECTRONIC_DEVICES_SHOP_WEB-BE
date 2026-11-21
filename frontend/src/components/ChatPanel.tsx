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
  onSend: (content: string) => Promise<boolean>
}

export default function ChatPanel({ messages, loading, error, onSend }: ChatPanelProps) {
  const [text, setText] = useState<string>('')
  const [sending, setSending] = useState<boolean>(false)
  const bottomRef = useRef<HTMLDivElement | null>(null)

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

  function handleKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      submit()
    }
  }

  return (
    <div className="notch flex h-full min-h-[400px] flex-col border border-line bg-card">
      <div className="flex-1 space-y-2 overflow-y-auto p-3" aria-live="polite">
        {loading && <p className="text-muted">Đang tải tin nhắn...</p>}
        {!loading && messages.length === 0 && error === '' && (
          <p className="text-muted">Chưa có tin nhắn nào. Hãy gửi tin đầu tiên.</p>
        )}
        {messages.map((message) => {
          let rowClass = 'flex justify-start'
          let bubbleClass = 'border border-line bg-soft text-ink'
          if (message.fromMe) {
            rowClass = 'flex justify-end'
            bubbleClass = 'bg-accent text-on-fill'
          }
          return (
            <div key={message.id} className={rowClass}>
              <div className={'notch-sm max-w-[80%] px-3 py-2 ' + bubbleClass}>
                <p className="whitespace-pre-wrap break-words">{message.content}</p>
                <p className="mt-1 font-mono text-xs opacity-90">{formatDateTime(message.createdAt)}</p>
              </div>
            </div>
          )
        })}
        <div ref={bottomRef} />
      </div>

      <form onSubmit={handleSubmit} className="border-t border-line p-3">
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
            className="input-field flex-1"
          />
          <Button type="submit" variant="primary" disabled={sending || text.trim() === ''}>
            Gửi
          </Button>
        </div>
      </form>
    </div>
  )
}
