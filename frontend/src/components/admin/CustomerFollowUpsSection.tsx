import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCustomerFollowUps } from '../../api/customers'
import type { CustomerFollowUp } from '../../types/customer'
import { getTodayText } from '../../utils/customerLinks'
import { getErrorText } from '../../utils/errors'
import { formatDay } from '../../utils/formatDate'
import Alert from '../Alert'

function getDueClass(dueDate: string): string {
  if (dueDate < getTodayText()) {
    return 'text-danger'
  }
  return 'text-warning'
}

function getTypeLabel(item: CustomerFollowUp): string {
  if (item.type === 'QUOTE') {
    return 'Báo giá'
  }
  return 'Ghi chú'
}

export default function CustomerFollowUpsSection() {
  const [items, setItems] = useState<CustomerFollowUp[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadFollowUps() {
      try {
        const data = await getCustomerFollowUps()
        setItems(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadFollowUps()
  }, [])

  return (
    <section aria-labelledby="follow-up-heading" className="notch mt-8 border border-line bg-card p-4">
      <h2 id="follow-up-heading" className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">
        Cần gọi lại hôm nay
      </h2>
      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && error === '' && items.length === 0 && (
        <p className="py-6 text-center text-muted">Không có khách nào cần gọi lại hôm nay.</p>
      )}
      {items.length > 0 && (
        <ul className="divide-y divide-line">
          {items.map((item, index) => (
            <li key={item.type + '-' + index} className="flex flex-wrap items-center justify-between gap-3 py-2">
              <div className="min-w-0 flex-1">
                <p className="text-sm">
                  <span className="notch-sm mr-2 inline-block border border-line-strong px-1.5 text-xs text-muted">{getTypeLabel(item)}</span>
                  <Link to={item.link} className="text-heading hover:text-brand hover:underline">
                    {item.title}
                  </Link>
                </p>
                <p className="mt-1 text-xs text-muted">
                  {item.customerKey !== null && (
                    <Link to={'/admin/customers/' + encodeURIComponent(item.customerKey)} className="text-brand hover:underline">
                      {item.customerName === null ? item.customerKey : item.customerName}
                    </Link>
                  )}
                  {item.customerKey === null && item.customerName}
                  {item.phone !== null && (
                    <a href={'tel:' + item.phone} className="ml-2 font-mono hover:underline">
                      {item.phone}
                    </a>
                  )}
                </p>
              </div>
              <span className={'text-sm font-semibold ' + getDueClass(item.dueDate)}>{formatDay(item.dueDate)}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
