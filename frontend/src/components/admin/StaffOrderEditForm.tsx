import { useState } from 'react'
import type { FormEvent } from 'react'
import { updateCounterOrder } from '../../api/counterOrders'
import Button from '../Button'
import { useToast } from '../../context/ToastContext'
import type { OrderDetail } from '../../types/admin'
import type { CounterPaymentMethod, UpdateCounterOrderRequest } from '../../types/counterOrder'
import { getCounterOrderErrorText } from '../../utils/counterOrderErrors'
import { checkAddress, MAX_NOTE } from '../../utils/validation'

interface StaffOrderEditFormProps {
  order: OrderDetail
  hasReceipts: boolean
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

export default function StaffOrderEditForm({ order, hasReceipts, onSaved }: StaffOrderEditFormProps) {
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

  function changePickup(pickup: boolean) {
    setPickupAtStore(pickup)
    if (pickup && paymentMethod === 'COD') {
      setPaymentMethod('CASH')
    }
    if (!pickup && paymentMethod === 'CASH') {
      setPaymentMethod('COD')
    }
  }

  const assemblyLocked = order.status === 'ASSEMBLING' || order.status === 'SHIPPING'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const deposit = Number(depositAmount)
    if (!hasReceipts && (depositAmount.trim() === '' || isNaN(deposit) || deposit < 0)) {
      setError('Tiền cọc phải là số không âm')
      return
    }
    if (!hasReceipts && deposit > order.totalPrice) {
      setError('Tiền cọc không được lớn hơn tổng đơn')
      return
    }
    const addressChanged = shippingAddress.trim() !== textOrEmpty(order.shippingAddress)
    if (!pickupAtStore && (shippingAddress.trim() === '' || (addressChanged && checkAddress(shippingAddress) !== ''))) {
      setError('Hãy nhập địa chỉ giao hàng từ 10 ký tự hoặc chọn khách nhận tại cửa hàng')
      return
    }
    setError('')
    setSaving(true)
    try {
      const data: UpdateCounterOrderRequest = {
        needsAssembly: needsAssembly,
        note: note.trim(),
        shippingAddress: shippingAddress.trim(),
        paymentMethod: paymentMethod,
        pickupAtStore: pickupAtStore,
      }
      if (!hasReceipts) {
        data.depositAmount = deposit
      }
      const result = await updateCounterOrder(order.orderId, data)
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
        {!hasReceipts && (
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
        )}
        {hasReceipts && (
          <p className="text-sm text-muted">Đơn đã có phiếu thu. Muốn đổi tiền cọc hãy dùng nút "Thu tiền" hoặc "Hoàn tiền" ở mục Thanh toán.</p>
        )}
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
            {(pickupAtStore || paymentMethod === 'CASH') && <option value="CASH">Tiền mặt tại cửa hàng</option>}
            {(!pickupAtStore || paymentMethod === 'COD') && <option value="COD">Thu tiền khi giao (COD)</option>}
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
        <input type="checkbox" checked={pickupAtStore} onChange={(event) => changePickup(event.target.checked)} />
        Khách nhận tại cửa hàng
      </label>
      {!pickupAtStore && (
        <div>
          <label htmlFor="edit-address" className="mb-1 block text-sm font-semibold">
            Địa chỉ giao hàng
          </label>
          <textarea id="edit-address" rows={2} className="input-field" maxLength={255} value={shippingAddress} onChange={(event) => setShippingAddress(event.target.value)} />
        </div>
      )}
      <div>
        <label htmlFor="edit-note" className="mb-1 block text-sm font-semibold">
          Ghi chú đơn
        </label>
        <textarea id="edit-note" rows={2} className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
      </div>
      {error !== '' && <p className="text-sm text-danger">{error}</p>}
      <Button type="submit" disabled={saving}>
        {saving ? 'Đang lưu...' : 'Lưu thông tin đơn'}
      </Button>
    </form>
  )
}
