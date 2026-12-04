import { useState } from 'react'
import type { FormEvent } from 'react'
import Button from '../Button'
import type { ReceiptMethod, ReceiptRequest, ReceiptType } from '../../types/cash'
import { readReceiptMethod } from '../../utils/cashLabels'
import { formatPrice } from '../../utils/formatPrice'
import { checkWholeNumber, MAX_NOTE, MAX_TOTAL } from '../../utils/validation'

export type ReceiptDialogMode = 'COLLECT' | 'REFUND' | 'MARK_PAID'

interface ReceiptDialogProps {
  mode: ReceiptDialogMode
  orderCode: string
  defaultAmount: number
  maxAmount: number
  saving: boolean
  onClose: () => void
  onSubmit: (data: ReceiptRequest) => void
}

function readIncomeType(value: string): ReceiptType {
  if (value === 'DEPOSIT') {
    return 'DEPOSIT'
  }
  return 'COLLECT'
}

function getDialogTitle(mode: ReceiptDialogMode): string {
  if (mode === 'REFUND') {
    return 'Hoàn tiền cho khách'
  }
  if (mode === 'MARK_PAID') {
    return 'Xác nhận đã thu đủ'
  }
  return 'Thu tiền'
}

export default function ReceiptDialog({ mode, orderCode, defaultAmount, maxAmount, saving, onClose, onSubmit }: ReceiptDialogProps) {
  const [type, setType] = useState<ReceiptType>('COLLECT')
  const [method, setMethod] = useState<ReceiptMethod>('CASH')
  const [amount, setAmount] = useState<string>(String(defaultAmount))
  const [note, setNote] = useState<string>('')
  const [error, setError] = useState<string>('')

  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const value = Number(amount)
    if (checkWholeNumber(amount, 1, MAX_TOTAL) !== '') {
      setError('Số tiền phải là số nguyên lớn hơn 0')
      return
    }
    if (value > maxAmount) {
      setError('Số tiền không được lớn hơn ' + formatPrice(maxAmount))
      return
    }
    if (mode === 'REFUND' && note.trim() === '') {
      setError('Phải ghi lý do hoàn tiền')
      return
    }
    setError('')
    let receiptType: ReceiptType = type
    if (mode === 'REFUND') {
      receiptType = 'REFUND'
    }
    if (mode === 'MARK_PAID') {
      receiptType = 'COLLECT'
    }
    onSubmit({ type: receiptType, method: method, amount: value, note: note.trim() })
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="receipt-dialog-title"
        className="notch w-full max-w-md border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="receipt-dialog-title" className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-heading">
          {getDialogTitle(mode)}
        </h2>
        <p className="mb-4 font-mono text-sm text-muted">{orderCode}</p>
        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'COLLECT' && (
            <div>
              <label htmlFor="receipt-type" className="mb-1 block text-sm font-semibold">
                Loại phiếu
              </label>
              <select id="receipt-type" className="input-field" value={type} onChange={(event) => setType(readIncomeType(event.target.value))}>
                <option value="COLLECT">Thu tiền hàng</option>
                <option value="DEPOSIT">Tiền cọc</option>
              </select>
            </div>
          )}
          <div>
            <label htmlFor="receipt-method" className="mb-1 block text-sm font-semibold">
              Hình thức
            </label>
            <select id="receipt-method" className="input-field" value={method} onChange={(event) => setMethod(readReceiptMethod(event.target.value))}>
              <option value="CASH">Tiền mặt (cần mở ca)</option>
              <option value="BANK_TRANSFER">Chuyển khoản</option>
            </select>
          </div>
          <div>
            <label htmlFor="receipt-amount" className="mb-1 block text-sm font-semibold">
              Số tiền
            </label>
            <input
              id="receipt-amount"
              type="number"
              min="1"
              className="input-field font-mono"
              value={amount}
              disabled={mode === 'MARK_PAID'}
              onChange={(event) => setAmount(event.target.value)}
            />
            <p className="mt-1 text-xs text-muted">Tối đa {formatPrice(maxAmount)}</p>
          </div>
          <div>
            <label htmlFor="receipt-note" className="mb-1 block text-sm font-semibold">
              {mode === 'REFUND' ? 'Lý do hoàn tiền (bắt buộc)' : 'Ghi chú'}
            </label>
            <textarea id="receipt-note" rows={2} className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
          </div>
          {error !== '' && <p className="text-sm text-danger">{error}</p>}
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Đóng
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu phiếu'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
