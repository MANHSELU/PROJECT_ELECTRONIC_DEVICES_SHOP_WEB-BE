import { useEffect, useState } from 'react'
import { getMyMessages, sendMyMessage } from '../api/messages'
import ChatPanel from '../components/ChatPanel'
import type { ChatMessage } from '../types/message'
import { getErrorText } from '../utils/errors'

const POLL_MS = 10000

// Trang chat của khách với shop
export default function MessagesPage() {
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  async function load() {
    try {
      const data = await getMyMessages()
      setMessages(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  // Tải lần đầu, sau đó hỏi lại mỗi 10 giây; dọn timer khi rời trang
  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  // Gửi tin rồi tải lại danh sách
  async function handleSend(content: string): Promise<boolean> {
    try {
      await sendMyMessage(content)
      await load()
      return true
    } catch (err) {
      setError(getErrorText(err))
      return false
    }
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="mb-1 text-2xl font-bold text-heading">Tin nhắn hỗ trợ</h1>
      <p className="mb-4 text-sm text-muted">Nhắn trực tiếp cho shop để được tư vấn linh kiện, báo giá, đơn hàng.</p>
      <div className="h-[60vh]">
        <ChatPanel messages={messages} loading={loading} error={error} onSend={handleSend} />
      </div>
    </div>
  )
}
