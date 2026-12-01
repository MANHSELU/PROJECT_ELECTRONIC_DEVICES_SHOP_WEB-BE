import type { Order, OrderStatus } from '../types/order'
import { getOrderSteps, statusLabel } from '../utils/orderLabels'

export default function OrderSteps({ order }: { order: Order }) {
  if (order.status === 'CANCELLED') {
    return <p className="notch-sm border border-danger bg-soft p-2 text-sm text-danger">Đơn hàng đã bị hủy.</p>
  }
  const steps: OrderStatus[] = getOrderSteps(order.source, order.needsAssembly === true, order.pickupAtStore === true, order.history)
  let currentIndex = -1
  for (let i = 0; i < steps.length; i++) {
    if (steps[i] === order.status) {
      currentIndex = i
    }
  }
  return (
    <ol className="mb-4 flex flex-wrap gap-2" aria-label="Các bước của đơn hàng">
      {steps.map((step, index) => {
        let stepClass = 'border-line-strong text-muted'
        if (index < currentIndex) {
          stepClass = 'border-success text-success'
        }
        if (index === currentIndex) {
          stepClass = 'border-accent text-accent font-semibold'
        }
        return (
          <li key={step} className={'notch-sm border bg-soft px-2 py-1 text-xs ' + stepClass} aria-current={index === currentIndex ? 'step' : undefined}>
            {index + 1}. {statusLabel(step)}
          </li>
        )
      })}
    </ol>
  )
}
