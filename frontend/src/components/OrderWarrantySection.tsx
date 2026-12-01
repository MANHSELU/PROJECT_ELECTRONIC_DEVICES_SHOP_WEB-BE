import { useEffect, useState } from 'react'
import { getOrderWarranties } from '../api/warranties'
import type { CustomerWarranty } from '../types/warranty'
import { formatDateTime } from '../utils/formatDate'
import { getResolutionLabel, getWarrantyStatusClass, getWarrantyStatusLabel } from '../utils/warrantyLabels'

interface OrderWarrantySectionProps {
  orderId: number
}

export default function OrderWarrantySection({ orderId }: OrderWarrantySectionProps) {
  const [tickets, setTickets] = useState<CustomerWarranty[]>([])

  useEffect(() => {
    async function loadTickets() {
      try {
        const data = await getOrderWarranties(orderId)
        setTickets(data)
      } catch (err) {
        setTickets([])
      }
    }
    loadTickets()
  }, [orderId])

  if (tickets.length === 0) {
    return null
  }

  return (
    <section className="mt-6 notch border border-line bg-card p-4">
      <h2 className="mb-3 font-display font-bold uppercase tracking-wide text-heading">Bảo hành</h2>
      <div className="space-y-4">
        {tickets.map((ticket) => (
          <div key={ticket.id} className="notch-sm border border-line p-3">
            <div className="mb-2 flex flex-wrap items-center gap-2">
              <span className="font-mono font-semibold text-brand">{ticket.code}</span>
              <span className="text-heading">{ticket.productName}</span>
              <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getWarrantyStatusClass(ticket.status)}>
                {getWarrantyStatusLabel(ticket.status)}
              </span>
            </div>
            {ticket.serialNumber !== null && <p className="text-xs text-muted">Serial: {ticket.serialNumber}</p>}
            {ticket.resolution !== null && <p className="text-sm">Cách xử lý: {getResolutionLabel(ticket.resolution)}</p>}
            <ol className="mt-2 space-y-1 border-l border-line pl-3 text-sm">
              {ticket.timeline.map((step, index) => (
                <li key={index}>
                  <span className="font-semibold">{getWarrantyStatusLabel(step.status)}</span>
                  <span className="text-xs text-muted"> · {formatDateTime(step.changedAt)}</span>
                </li>
              ))}
            </ol>
          </div>
        ))}
      </div>
    </section>
  )
}
