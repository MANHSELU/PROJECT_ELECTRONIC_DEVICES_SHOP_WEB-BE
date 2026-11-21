import { useEffect, useState } from 'react'
import { getConversationMessages, getConversations, sendAdminMessage } from '../../api/messages'
import Alert from '../../components/Alert'
import ChatPanel from '../../components/ChatPanel'
import type { ChatMessage, Conversation } from '../../types/message'
import { getErrorText } from '../../utils/errors'
import { formatDateTime } from '../../utils/orderLabels'

const POLL_MS = 10000

export default function AdminMessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [listError, setListError] = useState<string>('')
  const [chatError, setChatError] = useState<string>('')
  const [loadingList, setLoadingList] = useState<boolean>(true)
  const [loadingChat, setLoadingChat] = useState<boolean>(false)

  async function loadConversations() {
    try {
      const data = await getConversations()
      setConversations(data)
      setListError('')
    } catch (err) {
      setListError(getErrorText(err))
    }
    setLoadingList(false)
  }

  async function loadMessages(userId: number) {
    try {
      const data = await getConversationMessages(userId)
      setMessages(data)
      setChatError('')
    } catch (err) {
      setChatError(getErrorText(err))
    }
    setLoadingChat(false)
  }

  useEffect(() => {
    loadConversations()
    const timer = window.setInterval(loadConversations, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    if (selectedId === null) {
      return
    }
    const userId = selectedId
    setMessages([])
    setLoadingChat(true)
    loadMessages(userId)
    const timer = window.setInterval(() => loadMessages(userId), POLL_MS)
    return () => window.clearInterval(timer)
  }, [selectedId])

  async function handleSend(content: string): Promise<boolean> {
    if (selectedId === null) {
      return false
    }
    try {
      await sendAdminMessage(selectedId, content)
      await loadMessages(selectedId)
      await loadConversations()
      return true
    } catch (err) {
      setChatError(getErrorText(err))
      return false
    }
  }

  let selectedName = ''
  for (const item of conversations) {
    if (item.userId === selectedId) {
      selectedName = item.userName
    }
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Tin nhắn khách hàng</h1>
      {listError !== '' && <Alert type="error" text={listError} />}
      <div className="grid gap-4 md:grid-cols-[18rem_1fr]">
        <ul className="notch max-h-[70vh] overflow-y-auto border border-line bg-card">
          {loadingList && <li className="p-3 text-muted">Đang tải...</li>}
          {!loadingList && conversations.length === 0 && <li className="p-3 text-muted">Chưa có cuộc trò chuyện nào.</li>}
          {conversations.map((item) => {
            let rowClass = 'row-glow block w-full border-b border-line p-3 text-left'
            if (item.userId === selectedId) {
              rowClass = 'block w-full border-b border-line border-l-2 border-l-brand bg-soft p-3 text-left'
            }
            return (
              <li key={item.userId}>
                <button type="button" onClick={() => setSelectedId(item.userId)} className={rowClass}>
                  <span className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold text-heading">{item.userName}</span>
                    {item.unreadCount > 0 && (
                      <span className="rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-on-fill">
                        {item.unreadCount}
                        <span className="sr-only"> tin chưa đọc</span>
                      </span>
                    )}
                  </span>
                  <span className="block truncate text-sm text-muted">{item.lastMessage}</span>
                  <span className="block font-mono text-xs text-muted">{formatDateTime(item.lastAt)}</span>
                </button>
              </li>
            )
          })}
        </ul>

        <div className="h-[70vh]">
          {selectedId === null ? (
            <p className="notch border border-line bg-card p-4 text-muted">Chọn một cuộc trò chuyện để xem.</p>
          ) : (
            <div className="flex h-full flex-col">
              <p className="mb-2 font-display font-semibold uppercase tracking-wide text-heading">{selectedName}</p>
              <div className="min-h-0 flex-1">
                <ChatPanel messages={messages} loading={loadingChat} error={chatError} onSend={handleSend} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
