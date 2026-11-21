import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getNotifications, markAllNotificationsRead, markNotificationRead } from '../api/notifications'
import type { AppNotification } from '../types/notification'
import { replaceStatusCodesWithLabels } from '../utils/orderLabels'

const POLL_MS = 30000

// Hiển thị "x phút trước" cho thời gian thông báo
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

// Chuông thông báo: badge chưa đọc + danh sách thả xuống
export default function NotificationBell() {
  const navigate = useNavigate()
  const [items, setItems] = useState<AppNotification[]>([])
  const [unread, setUnread] = useState<number>(0)
  const [open, setOpen] = useState<boolean>(false)

  async function load() {
    try {
      const data = await getNotifications(0, 10)
      if (data !== null) {
        setItems(data.items)
        setUnread(data.unreadCount)
      }
    } catch (err) {
      // Lỗi mạng: giữ dữ liệu cũ
    }
  }

  // Tải lần đầu rồi hỏi lại mỗi 30 giây; dọn timer khi huỷ
  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  // Bấm vào một thông báo: đánh dấu đã đọc rồi mở link
  async function handleClick(item: AppNotification) {
    setOpen(false)
    if (!item.read) {
      try {
        await markNotificationRead(item.id)
      } catch (err) {
        // Bỏ qua, vẫn mở link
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
      // Bỏ qua
    }
    await load()
  }

  return (
    <div className="relative">
      <button
        type="button"
        onClick={() => setOpen(!open)}
        aria-expanded={open}
        aria-label={'Thông báo, ' + unread + ' chưa đọc'}
        className="relative hover:underline"
      >
        <span>Thông báo</span>
        {unread > 0 && (
          <span className="ml-1 inline-block rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-on-fill">{unread}</span>
        )}
      </button>

      {open && (
        <div className="absolute right-0 z-20 mt-2 w-80 max-w-[90vw] rounded border border-line bg-card text-ink shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-3 py-2">
            <span className="font-semibold text-heading">Thông báo</span>
            <button type="button" onClick={handleReadAll} className="text-sm text-info underline">
              Đánh dấu đã đọc tất cả
            </button>
          </div>
          <ul className="max-h-96 overflow-y-auto">
            {items.length === 0 && <li className="p-3 text-sm text-muted">Chưa có thông báo nào.</li>}
            {items.map((item) => {
              let rowClass = 'block w-full border-b border-line px-3 py-2 text-left hover:bg-soft'
              if (!item.read) {
                rowClass = rowClass + ' bg-soft'
              }
              return (
                <li key={item.id}>
                  <button type="button" onClick={() => handleClick(item)} className={rowClass}>
                    <span className="block text-sm font-semibold">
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
