import { useEffect, useState } from 'react'
import { getChatUnread } from '../../api/staffChat'
import CustomerMessages from '../../components/admin/messages/CustomerMessages'
import StaffChatPanel from '../../components/admin/chat/StaffChatPanel'
import { useAuth } from '../../context/AuthContext'

const POLL_MS = 10000

export default function AdminMessagesPage() {
  const { user } = useAuth()
  const canSeeCustomers = user !== null && user.role !== 'TECHNICIAN'
  const [tab, setTab] = useState<'CUSTOMER' | 'STAFF'>(canSeeCustomers ? 'CUSTOMER' : 'STAFF')
  const [staffUnread, setStaffUnread] = useState<number>(0)

  useEffect(() => {
    async function loadUnread() {
      try {
        const data = await getChatUnread()
        setStaffUnread(data.count)
      } catch (err) {
        setStaffUnread(0)
      }
    }
    loadUnread()
    const timer = window.setInterval(loadUnread, POLL_MS)
    return () => window.clearInterval(timer)
  }, [])

  function getTabClass(active: boolean): string {
    const base = 'border-b-2 px-4 py-2 font-display font-semibold uppercase tracking-wide '
    if (active) {
      return base + 'border-accent text-accent'
    }
    return base + 'border-transparent text-muted hover:text-heading'
  }

  return (
    <div className="flex h-[calc(100dvh-6rem)] flex-col md:h-[calc(100dvh-7rem)]">
      <h1 className="mb-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">Tin nhắn</h1>
      <div className="mb-3 flex gap-1 border-b border-line" role="tablist">
        {canSeeCustomers && (
          <button type="button" role="tab" aria-selected={tab === 'CUSTOMER'} className={getTabClass(tab === 'CUSTOMER')} onClick={() => setTab('CUSTOMER')}>
            Khách hàng
          </button>
        )}
        <button type="button" role="tab" aria-selected={tab === 'STAFF'} className={getTabClass(tab === 'STAFF')} onClick={() => setTab('STAFF')}>
          Nội bộ
          {staffUnread > 0 && <span className="ml-2 rounded-full bg-hot px-2 py-0.5 text-xs font-bold text-on-fill">{staffUnread}</span>}
        </button>
      </div>
      {tab === 'CUSTOMER' && canSeeCustomers && <CustomerMessages />}
      {tab === 'STAFF' && <StaffChatPanel />}
    </div>
  )
}
