import { useEffect, useRef, useState } from 'react'
import { getChatMessages, getChatRooms, sendChatMessage } from '../../../api/staffChat'
import type { StaffChatMessage, StaffChatRoom } from '../../../types/staffChat'
import { getErrorText } from '../../../utils/errors'
import Alert from '../../Alert'
import Avatar from '../messages/Avatar'
import EmptyThread from '../messages/EmptyThread'
import MessageComposer from '../messages/MessageComposer'
import MessageThread from '../messages/MessageThread'
import ChatRoomList from './ChatRoomList'
import NewChatDialog from './NewChatDialog'
import RoomMembersDialog from './RoomMembersDialog'

const POLL_MS = 5000

export default function StaffChatPanel() {
  const [rooms, setRooms] = useState<StaffChatRoom[]>([])
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [messages, setMessages] = useState<StaffChatMessage[]>([])
  const [listError, setListError] = useState<string>('')
  const [chatError, setChatError] = useState<string>('')
  const [loadingList, setLoadingList] = useState<boolean>(true)
  const [loadingChat, setLoadingChat] = useState<boolean>(false)
  const [newChatOpen, setNewChatOpen] = useState<boolean>(false)
  const [membersOpen, setMembersOpen] = useState<boolean>(false)
  const selectedRef = useRef<number | null>(null)

  async function loadRooms() {
    try {
      setRooms(await getChatRooms())
      setListError('')
    } catch (err) {
      setListError(getErrorText(err))
    }
    setLoadingList(false)
  }

  async function loadMessages(roomId: number) {
    try {
      const data = await getChatMessages(roomId)
      if (selectedRef.current !== roomId) {
        return
      }
      setMessages(data)
      setChatError('')
    } catch (err) {
      if (selectedRef.current !== roomId) {
        return
      }
      setChatError(getErrorText(err))
    }
    setLoadingChat(false)
  }

  useEffect(() => {
    loadRooms()
    const timer = window.setInterval(loadRooms, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  useEffect(() => {
    selectedRef.current = selectedId
    if (selectedId === null) {
      return
    }
    const roomId = selectedId
    setMessages([])
    setChatError('')
    setLoadingChat(true)
    loadMessages(roomId)
    const timer = window.setInterval(() => loadMessages(roomId), POLL_MS)
    return () => window.clearInterval(timer)
  }, [selectedId])

  async function handleSend(content: string): Promise<boolean> {
    if (selectedId === null) {
      return false
    }
    try {
      await sendChatMessage(selectedId, content)
      await loadMessages(selectedId)
      await loadRooms()
      return true
    } catch (err) {
      setChatError(getErrorText(err))
      return false
    }
  }

  async function handleOpened(room: StaffChatRoom) {
    setNewChatOpen(false)
    await loadRooms()
    setSelectedId(room.id)
  }

  function handleChanged(room: StaffChatRoom) {
    const updated: StaffChatRoom[] = []
    for (let i = 0; i < rooms.length; i++) {
      if (rooms[i].id === room.id) {
        updated.push(room)
      } else {
        updated.push(rooms[i])
      }
    }
    setRooms(updated)
  }

  async function handleLeft() {
    setMembersOpen(false)
    setSelectedId(null)
    await loadRooms()
  }

  let selected: StaffChatRoom | null = null
  for (const room of rooms) {
    if (room.id === selectedId) {
      selected = room
    }
  }

  let listClass = 'min-h-0 border-line md:block md:border-r'
  let threadClass = 'hidden min-h-0 md:block'
  if (selected !== null) {
    listClass = 'hidden min-h-0 border-line md:block md:border-r'
    threadClass = 'min-h-0'
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {listError !== '' && <Alert type="error" text={listError} />}
      <div className="grid min-h-0 flex-1 grid-rows-1 overflow-hidden rounded-lg border border-line bg-card md:grid-cols-[20rem_minmax(0,1fr)]">
        <div className={listClass}>
          <ChatRoomList rooms={rooms} loading={loadingList} selectedId={selectedId} onSelect={setSelectedId} onNewChat={() => setNewChatOpen(true)} />
        </div>
        <div className={threadClass}>
          {selected === null ? (
            <EmptyThread />
          ) : (
            <div className="flex h-full min-h-0 flex-col">
              <div className="flex items-center gap-3 border-b border-line px-4 py-3">
                <button type="button" className="icon-button shrink-0 md:hidden" aria-label="Quay lại danh sách" onClick={() => setSelectedId(null)}>
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
                    <path d="M15 6l-6 6 6 6" />
                  </svg>
                </button>
                <Avatar name={selected.name} />
                <div className="min-w-0 flex-1">
                  <h2 className="truncate font-display font-bold text-heading">{selected.name}</h2>
                  <p className="truncate text-sm text-muted">
                    {selected.type === 'GROUP' ? 'Nhóm · ' + selected.members.length + ' thành viên' : 'Chat 1-1'}
                  </p>
                </div>
                {selected.type === 'GROUP' && (
                  <button type="button" className="btn btn-secondary shrink-0 text-sm" onClick={() => setMembersOpen(true)}>
                    Thành viên
                  </button>
                )}
              </div>
              <MessageThread key={'chat-thread-' + selected.id} messages={messages} loading={loadingChat} />
              <MessageComposer key={'chat-composer-' + selected.id} error={chatError} showQuickReplies={false} onSend={handleSend} />
            </div>
          )}
        </div>
      </div>
      {newChatOpen && <NewChatDialog onClose={() => setNewChatOpen(false)} onOpened={handleOpened} />}
      {membersOpen && selected !== null && (
        <RoomMembersDialog room={selected} onClose={() => setMembersOpen(false)} onChanged={handleChanged} onLeft={handleLeft} />
      )}
    </div>
  )
}
