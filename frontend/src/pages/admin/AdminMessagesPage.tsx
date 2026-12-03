import { useEffect, useRef, useState } from 'react'
import { getConversationMessages, getConversations, sendAdminMessage } from '../../api/messages'
import Alert from '../../components/Alert'
import ConversationList from '../../components/admin/messages/ConversationList'
import EmptyThread from '../../components/admin/messages/EmptyThread'
import MessageComposer from '../../components/admin/messages/MessageComposer'
import MessageThread from '../../components/admin/messages/MessageThread'
import ThreadHeader from '../../components/admin/messages/ThreadHeader'
import type { ChatMessage, Conversation } from '../../types/message'
import { getErrorText } from '../../utils/errors'

const POLL_MS = 10000

export default function AdminMessagesPage() {
  const [conversations, setConversations] = useState<Conversation[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messages, setMessages] = useState<ChatMessage[]>([])
  const [listError, setListError] = useState<string>('')
  const [chatError, setChatError] = useState<string>('')
  const [loadingList, setLoadingList] = useState<boolean>(true)
  const [loadingChat, setLoadingChat] = useState<boolean>(false)
  const selectedRef = useRef<number | null>(null)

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
      if (selectedRef.current !== userId) {
        return
      }
      setMessages(data)
      setChatError('')
    } catch (err) {
      if (selectedRef.current !== userId) {
        return
      }
      setChatError(getErrorText(err))
    }
    setLoadingChat(false)
  }

  async function openConversation(userId: number) {
    await loadMessages(userId)
    await loadConversations()
  }

  useEffect(() => {
    loadConversations()
    const timer = window.setInterval(loadConversations, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    selectedRef.current = selectedId
    if (selectedId === null) {
      return
    }
    const userId = selectedId
    setMessages([])
    setChatError('')
    setLoadingChat(true)
    openConversation(userId)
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

  let selected: Conversation | null = null
  for (const item of conversations) {
    if (item.userId === selectedId) {
      selected = item
    }
  }

  let listClass = 'min-h-0 border-line md:block md:border-r'
  let threadClass = 'hidden min-h-0 md:block'
  if (selected !== null) {
    listClass = 'hidden min-h-0 border-line md:block md:border-r'
    threadClass = 'min-h-0'
  }

  return (
    <div className="flex h-[calc(100dvh-6rem)] flex-col md:h-[calc(100dvh-7rem)]">
      <h1 className="mb-3 font-display text-2xl font-bold uppercase tracking-wide text-heading">Tin nhắn khách hàng</h1>
      {listError !== '' && <Alert type="error" text={listError} />}
      <div className="grid min-h-0 flex-1 grid-rows-1 overflow-hidden rounded-lg border border-line bg-card md:grid-cols-[20rem_minmax(0,1fr)]">
        <div className={listClass}>
          <ConversationList conversations={conversations} loading={loadingList} selectedId={selectedId} onSelect={setSelectedId} />
        </div>
        <div className={threadClass}>
          {selected === null ? (
            <EmptyThread />
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <ThreadHeader conversation={selected} onBack={() => setSelectedId(null)} />
              <MessageThread key={'thread-' + selected.userId} messages={messages} loading={loadingChat} />
              <MessageComposer key={'composer-' + selected.userId} error={chatError} onSend={handleSend} />
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
