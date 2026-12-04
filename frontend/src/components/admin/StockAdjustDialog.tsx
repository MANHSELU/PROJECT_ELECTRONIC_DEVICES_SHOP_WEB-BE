import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { adjustStock } from '../../api/stock'
import { ApiError } from '../../api/client'
import Alert from '../Alert'
import Button from '../Button'
import type { StockMovement } from '../../types/stock'
import { MAX_STOCK } from '../../utils/validation'

interface StockAdjustDialogProps {
  productId: number
  productName: string
  currentQuantity: number
  onClose: () => void
  onDone: (movement: StockMovement) => void
}

function getAdjustErrorText(error: unknown): string {
  if (error instanceof ApiError) {
    if (error.status === 403) {
      return 'Bạn không có quyền điều chỉnh kho'
    }
    if (error.message !== '') {
      return error.message
    }
  }
  return 'Không điều chỉnh được tồn kho'
}

export default function StockAdjustDialog({ productId, productName, currentQuantity, onClose, onDone }: StockAdjustDialogProps) {
  const [change, setChange] = useState<string>('')
  const [reason, setReason] = useState<string>('')
  const [error, setError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  let changeNumber = Number(change)
  let afterText = '-'
  if (change.trim() !== '' && Number.isInteger(changeNumber)) {
    afterText = String(currentQuantity + changeNumber)
  } else {
    changeNumber = NaN
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (isNaN(changeNumber) || changeNumber === 0) {
      setError('Số lượng thay đổi phải là số nguyên khác 0 (ví dụ 5 hoặc -2)')
      return
    }
    if (currentQuantity + changeNumber < 0) {
      setError('Tồn kho sau điều chỉnh không được âm')
      return
    }
    if (currentQuantity + changeNumber > MAX_STOCK) {
      setError('Tồn kho tối đa 100.000')
      return
    }
    if (reason.trim() === '') {
      setError('Hãy nhập lý do điều chỉnh')
      return
    }
    setSaving(true)
    try {
      const movement = await adjustStock(productId, { quantityChange: changeNumber, reason: reason.trim() })
      setSaving(false)
      onDone(movement)
    } catch (err) {
      setError(getAdjustErrorText(err))
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="stock-adjust-title"
        className="notch w-full max-w-md border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="stock-adjust-title" className="mb-1 font-display text-lg font-bold uppercase tracking-wide text-heading">
          Điều chỉnh kho
        </h2>
        <p className="mb-4 text-sm text-muted">{productName}</p>
        {error !== '' && <Alert type="error" text={error} />}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="notch-sm flex justify-between border border-line bg-soft p-3 text-sm">
            <span>
              Hiện có: <strong className="font-mono text-heading">{currentQuantity}</strong>
            </span>
            <span>
              Sau điều chỉnh: <strong className="font-mono text-brand">{afterText}</strong>
            </span>
          </div>
          <div>
            <label htmlFor="adjust-change" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Số lượng thay đổi (+ thêm, - bớt) *
            </label>
            <input
              id="adjust-change"
              type="number"
              step={1}
              className="input-field font-mono"
              placeholder="Ví dụ: 5 hoặc -2"
              value={change}
              autoFocus
              onChange={(event) => setChange(event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="adjust-reason" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Lý do *
            </label>
            <textarea
              id="adjust-reason"
              rows={3}
              maxLength={500}
              className="input-field"
              placeholder="Ví dụ: kiểm kê thực tế, hàng hỏng khi vận chuyển"
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu điều chỉnh'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
