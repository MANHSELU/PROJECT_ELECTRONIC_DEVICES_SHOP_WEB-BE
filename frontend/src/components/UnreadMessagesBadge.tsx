import { useEffect, useState } from 'react'
import { getAdminUnreadCount, getMyUnreadCount } from '../api/messages'
import { getChatUnread } from '../api/staffChat'

const POLL_MS = 30000

export default function UnreadMessagesBadge({ admin }: { admin: boolean }) {
  const [count, setCount] = useState<number>(0)

  async function load() {
    let total = 0
    if (admin) {
      try {
        const data = await getAdminUnreadCount()
        total = total + data.count
      } catch (err) {
      }
      try {
        const data = await getChatUnread()
        total = total + data.count
      } catch (err) {
      }
    } else {
      try {
        const data = await getMyUnreadCount()
        total = data.count
      } catch (err) {
      }
    }
    setCount(total)
  }

  useEffect(() => {
    load()
    const timer = window.setInterval(load, POLL_MS)
    return () => window.clearInterval(timer)
  }, [admin])

  if (count <= 0) {
    return null
  }
  return (
    <span className="ml-1 inline-block rounded-full bg-hot px-2 py-0.5 text-xs font-bold text-on-fill">
      {count}
      <span className="sr-only"> tin chưa đọc</span>
    </span>
  )
}
