import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notifications'
import { useClickOutside } from '../hooks/useClickOutside'
import type { AppNotification } from '../types/notification'
import { replaceStatusCodesWithLabels } from '../utils/orderLabels'

const POLL_MS = 30000

function relativeTime(text: string): string {
  const date = new Date(text)
  if (Number.isNaN(date.getTime())) {
    return text
  }
  const seconds = Math.floor((Date.now() - date.getTime()) / 1000)
  if (seconds < 60) {
    return 'Vừa xong'
  }
  const minutes = Math.floor(seconds / 60)
  if (minutes < 60) {
    return minutes + ' phút trước'
  }
  const hours = Math.floor(minutes / 60)
  if (hours < 24) {
    return hours + ' giờ trước'
  }
  const days = Math.floor(hours / 24)
  return days + ' ngày trước'
}

export default function NotificationBell() {
  const navigate = useNavigate()
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState<number>(0)
  const [open, setOpen] = useState<boolean>(false)
  const boxRef = useRef<HTMLDivElement>(null)

  function close() {
    setOpen(false)
  }

  useClickOutside(boxRef, open, close)

  async function load() {
    try {
      const data = await getNotifications(0, 10)
      if (data !== null) {
        setItems(data.items)
        setUnread(data.unreadCount)
      }
    } catch (err) {
    }
  }

  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  async function handleClick(item: AppNotification) {
    setOpen(false)
    if (!item.read) {
      try {
        await markNotificationRead(item.id)
      } catch (err) {
      }
      await load()
    }
    if (item.link) {
      navigate(item.link)
    }
  }

  async function handleReadAll() {
    try {
      await markAllNotificationsRead()
    } catch (err) {
    }
    await load()
  }

  return (
    <div ref={boxRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={'Thông báo, ' + unread + ' chưa đọc'}
        title="Thông báo"
        className="icon-button"
      >
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
          <path d="M6 8a6 6 0 1 1 12 0c0 7 3 9 3 9H3s3-2 3-9M10.3 21a1.94 1.94 0 0 0 3.4 0" />
        </svg>
        {unread > 0 && <span className="icon-badge">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="notch absolute right-0 z-20 mt-2 w-80 max-w-[90vw] border border-line bg-card text-ink shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="font-display font-semibold uppercase tracking-wide text-heading">Thông báo</span>
            <button type="button" onClick={handleReadAll} className="text-xs text-accent underline-offset-4 hover:underline">
              Đánh dấu đã đọc tất cả
            </button>
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="p-3 text-sm text-muted">Chưa có thông báo nào.</li>}
            {items.map((item) => {
              let rowClass = 'row-glow block w-full border-b border-line px-3 py-2 text-left'
              if (!item.read) {
                rowClass = rowClass + ' bg-soft'
              }
              return (
                <li key={item.id}>
                  <button type="button" onClick={() => handleClick(item)} className={rowClass}>
                    <span className="block text-sm font-semibold text-heading">
                      {!item.read && <span className="sr-only">(Chưa đọc) </span>}
                      {item.title}
                    </span>
                    <span className="block text-sm text-muted">{replaceStatusCodesWithLabels(item.message)}</span>
                    <span className="block font-mono text-xs text-muted">{relativeTime(item.createdAt)}</span>
                  </button>
                </li>
              )
            })}
          </ul>
        </div>
      )}
    </div>
  )
}
