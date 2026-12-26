import { useRef, useState } from 'react'
import type { FormEvent, KeyboardEvent } from 'react'
import Alert from '../../Alert'
import Button from '../../Button'

const QUICK_REPLIES: { label: string; text: string }[] = [
  { label: 'Chào khách', text: 'Chào bạn, shop có thể hỗ trợ gì cho bạn?' },
  { label: 'Đang kiểm tra', text: 'Shop đã nhận được tin nhắn, bạn chờ shop kiểm tra một chút nhé.' },
  { label: 'Xin mã đơn', text: 'Bạn cho shop xin mã đơn hàng để kiểm tra nhé.' },
  { label: 'Cảm ơn', text: 'Cảm ơn bạn đã liên hệ NeonRig!' },
]

interface MessageComposerProps {
  error: string
  showQuickReplies?: boolean
  onSend: (content: string) => Promise<boolean>
}

export default function MessageComposer({ error, showQuickReplies = true, onSend }: MessageComposerProps) {
  const [text, setText] = useState<string>('')
  const [sending, setSending] = useState<boolean>(false)
  const inputRef = useRef<HTMLTextAreaElement | null>(null)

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
    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
      event.preventDefault()
      submit()
    }
  }

  function fillReply(reply: string) {
    setText(reply)
    if (inputRef.current !== null) {
      inputRef.current.focus()
    }
  }

  return (
    <form onSubmit={handleSubmit} className="border-t border-line p-3">
      {error !== '' && <Alert type="error" text={error} />}
      {showQuickReplies && (
      <div className="mb-2 flex gap-2 overflow-x-auto">
        {QUICK_REPLIES.map((reply) => (
          <button
            key={reply.label}
            type="button"
            title={reply.text}
            className="shrink-0 rounded-full border border-line-strong px-3 py-1 text-xs font-semibold text-ink hover:border-accent hover:text-accent"
            onClick={() => fillReply(reply.text)}
          >
            {reply.label}
          </button>
        ))}
      </div>
      )}
      <label htmlFor="admin-chat-input" className="sr-only">
        Nội dung tin nhắn
      </label>
      <div className="flex items-end gap-2">
        <textarea
          id="admin-chat-input"
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={handleKeyDown}
          maxLength={1000}
          rows={2}
          placeholder="Nhập tin nhắn (Enter để gửi, Shift+Enter xuống dòng)"
          className="input-field flex-1 resize-none"
        />
        <Button type="submit" variant="primary" disabled={sending || text.trim() === ''}>
          Gửi
        </Button>
      </div>
    </form>
  )
}
