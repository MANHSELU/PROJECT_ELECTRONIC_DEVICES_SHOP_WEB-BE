import { useEffect, useState } from 'react'
import { getAdminUnreadCount, getMyUnreadCount } from '../api/messages'

const POLL_MS = 30000

// Số tin nhắn chưa đọc (admin = tin khách gửi, member = tin shop gửi); 0 thì ẩn
export default function UnreadMessagesBadge({ admin }: { admin: boolean }) {
  const [count, setCount] = useState<number>(0)

  async function load() {
    try {
      let data = null
      if (admin) {
        data = await getAdminUnreadCount()
      } else {
        data = await getMyUnreadCount()
      }
      if (data !== null) {
        setCount(data.count)
      }
    } catch (err) {
      // Lỗi mạng: giữ số cũ
    }
  }

  // Hỏi lại mỗi 30 giây, dọn timer khi huỷ
  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(timer)
  }, [admin])

  if (count <= 0) {
    return null
  }
  return (
    <span className="ml-1 inline-block rounded-full bg-danger px-2 py-0.5 text-xs font-bold text-on-fill">
      {count}
      <span className="sr-only"> tin chưa đọc</span>
    </span>
  )
}
