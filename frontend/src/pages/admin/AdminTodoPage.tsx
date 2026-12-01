import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getTodoCounts } from '../../api/todo'
import Alert from '../../components/Alert'
import type { TodoCounts } from '../../types/todo'
import { getErrorText } from '../../utils/errors'

interface TodoCard {
  title: string
  description: string
  count: number
  to: string
}

export default function AdminTodoPage() {
  const [counts, setCounts] = useState<TodoCounts | null>(null)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function load() {
      try {
        const data = await getTodoCounts()
        setCounts(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    load()
  }, [])

  const cards: TodoCard[] = []
  if (counts !== null) {
    cards.push({ title: 'Đơn web chờ xác nhận', description: 'Gọi khách và xác nhận đơn', count: counts.webOrdersPending, to: '/admin/orders?status=PENDING&source=WEB' })
    cards.push({ title: 'Đơn chờ hàng về', description: 'Theo dõi hàng đặt nhà cung cấp', count: counts.ordersWaitingStock, to: '/admin/orders?status=WAITING_STOCK' })
    cards.push({ title: 'Việc đặt hàng NCC chưa xong', description: 'Hỏi giá, đặt hàng, nhập kho khi về', count: counts.procurementsOpen, to: '/admin/procurements' })
    cards.push({ title: 'Đơn sẵn sàng giao', description: 'Giao hàng hoặc báo khách đến nhận', count: counts.ordersReady, to: '/admin/orders?status=READY' })
    cards.push({ title: 'Máy đang chờ / đang lắp', description: 'Xem hàng chờ lắp ráp', count: counts.assemblyQueue, to: '/admin/assembly' })
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Việc cần làm</h1>
      {error !== '' && <Alert type="error" text={error} />}
      {counts === null && error === '' && <p className="text-muted">Đang tải...</p>}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {cards.map((card) => (
          <Link key={card.title} to={card.to} className="notch block border border-line bg-card p-5 transition-colors hover:border-cyan-400/60">
            <p className="font-display text-sm font-semibold uppercase tracking-wide text-muted">{card.title}</p>
            <p className={card.count > 0 ? 'mt-2 font-mono text-4xl font-bold text-brand' : 'mt-2 font-mono text-4xl font-bold text-muted'}>{card.count}</p>
            <p className="mt-2 text-sm text-muted">{card.description}</p>
          </Link>
        ))}
      </div>
    </div>
  )
}
