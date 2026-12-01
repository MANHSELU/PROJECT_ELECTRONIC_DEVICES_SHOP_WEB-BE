import { useState } from 'react'
import type { FormEvent } from 'react'
import { updateCounterOrder } from '../../api/counterOrders'
import Button from '../Button'
import { useToast } from '../../context/ToastContext'
import type { OrderDetail } from '../../types/admin'
import type { CounterPaymentMethod } from '../../types/counterOrder'
import { getCounterOrderErrorText } from '../../utils/counterOrderErrors'

interface StaffOrderEditFormProps {
  order: OrderDetail
  onSaved: (order: OrderDetail) => void
}

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

function readPaymentMethod(value: string): CounterPaymentMethod {
  if (value === 'COD' || value === 'BANK_TRANSFER') {
    return value
  }
  return 'CASH'
}

export default function StaffOrderEditForm({ order, onSaved }: StaffOrderEditFormProps) {
  const { showToast } = useToast()
  let startDeposit = '0'
  if (order.depositAmount !== null) {
    startDeposit = String(order.depositAmount)
  }
  const [depositAmount, setDepositAmount] = useState<string>(startDeposit)
  const [needsAssembly, setNeedsAssembly] = useState<boolean>(order.needsAssembly)
  const [pickupAtStore, setPickupAtStore] = useState<boolean>(order.pickupAtStore)
  const [shippingAddress, setShippingAddress] = useState<string>(textOrEmpty(order.shippingAddress))
  const [paymentMethod, setPaymentMethod] = useState<CounterPaymentMethod>(readPaymentMethod(order.paymentMethod))
  const [note, setNote] = useState<string>(textOrEmpty(order.note))
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  const assemblyLocked = order.status === 'ASSEMBLING' || order.status === 'SHIPPING'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const deposit = Number(depositAmount)
    if (depositAmount.trim() === '' || isNaN(deposit) || deposit < 0) {
      setError('Tiền cọc phải là số không âm')
      return
    }
    if (deposit > order.totalPrice) {
      setError('Tiền cọc không được lớn hơn tổng đơn')
      return
    }
    if (!pickupAtStore && shippingAddress.trim() === '') {
      setError('Hãy nhập địa chỉ giao hàng hoặc chọn khách nhận tại cửa hàng')
      return
    }
    setError('')
    setSaving(true)
    try {
      const result = await updateCounterOrder(order.orderId, {
        depositAmount: deposit,
        needsAssembly: needsAssembly,
        note: note.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod: paymentMethod,
        pickupAtStore: pickupAtStore,
      })
      onSaved(result)
      showToast('success', 'Đã lưu thông tin đơn')
    } catch (err) {
      setError(getCounterOrderErrorText(err))
    }
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label htmlFor="edit-deposit" className="mb-1 block text-sm font-semibold">
            Tiền cọc
          </label>
          <input
            id="edit-deposit"
            type="number"
            min="0"
            className="input-field font-mono"
            value={depositAmount}
            onChange={(event) => setDepositAmount(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="edit-payment" className="mb-1 block text-sm font-semibold">
            Thanh toán
          </label>
          <select
            id="edit-payment"
            className="input-field"
            value={paymentMethod}
            onChange={(event) => setPaymentMethod(readPaymentMethod(event.target.value))}
          >
            <option value="CASH">Tiền mặt tại cửa hàng</option>
            <option value="COD">Thu tiền khi giao (COD)</option>
            <option value="BANK_TRANSFER">Chuyển khoản</option>
          </select>
        </div>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={needsAssembly} disabled={assemblyLocked} onChange={(event) => setNeedsAssembly(event.target.checked)} />
        Cần lắp ráp
        {assemblyLocked && <span className="text-xs text-muted">(đã vào bước lắp ráp hoặc giao, không đổi được)</span>}
      </label>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={pickupAtStore} onChange={(event) => setPickupAtStore(event.target.checked)} />
        Khách nhận tại cửa hàng
      </label>
      {!pickupAtStore && (
        <div>
          <label htmlFor="edit-address" className="mb-1 block text-sm font-semibold">
            Địa chỉ giao hàng
          </label>
          <textarea id="edit-address" rows={2} className="input-field" value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} />
        </div>
      )}
      <div>
        <label htmlFor="edit-note" className="mb-1 block text-sm font-semibold">
          Ghi chú đơn
        </label>
        <textarea id="edit-note" rows={2} className="input-field" value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {error !== '' && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={saving}>
        {saving ? 'Đang lưu...' : 'Lưu thông tin đơn'}
      </Button>
    </form>
  )
}
