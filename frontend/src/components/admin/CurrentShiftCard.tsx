import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { closeCurrentShift, getCurrentShift, openShift } from '../../api/cashReceipts'
import Button from '../Button'
import Price from '../Price'
import { useToast } from '../../context/ToastContext'
import type { CashShift } from '../../types/cash'
import { formatDateTime } from '../../utils/formatDate'
import { formatSignedPrice } from '../../utils/cashLabels'
import { getErrorText } from '../../utils/errors'
import { checkWholeNumber, MAX_MONEY, MAX_NOTE, MAX_TOTAL } from '../../utils/validation'

interface CurrentShiftCardProps {
  onChanged: () => void
}

export default function CurrentShiftCard({ onChanged }: CurrentShiftCardProps) {
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [shift, setShift] = useState<CashShift | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [openingCash, setOpeningCash] = useState<string>('0')
  const [countedCash, setCountedCash] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [error, setError] = useState<string>('')

  async function loadShift() {
    try {
      const data = await getCurrentShift()
      setShift(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadShift()
  }, [])

  async function handleOpen(event: FormEvent) {
    event.preventDefault()
    const value = Number(openingCash)
    if (checkWholeNumber(openingCash, 0, MAX_MONEY) !== '') {
      setError('Tiền đầu ca phải là số nguyên từ 0 đến 1 tỷ')
      return
    }
    setSaving(true)
    try {
      const data = await openShift(value)
      setShift(data)
      setError('')
      showToast('success', 'Đã mở ca')
      onChanged()
    } catch (err) {
      setError(getErrorText(err))
    }
    setSaving(false)
  }

  async function handleClose(event: FormEvent) {
    event.preventDefault()
    if (shift === null) {
      return
    }
    const value = Number(countedCash)
    if (checkWholeNumber(countedCash, 0, MAX_TOTAL) !== '') {
      setError('Tiền mặt đếm được phải là số nguyên từ 0 đến 10 tỷ')
      return
    }
    if (value !== shift.expectedCash && note.trim() === '') {
      setError('Tiền đếm được bị lệch, hãy ghi chú lý do')
      return
    }
    setSaving(true)
    try {
      const closed = await closeCurrentShift(value, note.trim())
      setShift(null)
      setCountedCash('')
      setNote('')
      setError('')
      showToast('success', 'Đã chốt ca')
      onChanged()
      navigate('/admin/shifts/' + closed.id)
    } catch (err) {
      setError(getErrorText(err))
    }
    setSaving(false)
  }

  if (loading) {
    return <p className="text-muted">Đang tải ca làm việc...</p>
  }

  if (shift === null) {
    return (
      <section className="notch border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Chưa mở ca</h2>
        <p className="mb-3 text-sm text-muted">Mở ca trước khi thu tiền mặt. Nhập số tiền mặt có sẵn trong két lúc bắt đầu ca.</p>
        <form onSubmit={handleOpen} className="flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="opening-cash" className="mb-1 block text-sm font-semibold">
              Tiền đầu ca
            </label>
            <input
              id="opening-cash"
              type="number"
              min="0"
              className="input-field font-mono"
              value={openingCash}
              onChange={(event) => setOpeningCash(event.target.value)}
            />
          </div>
          <Button type="submit" variant="primary" disabled={saving}>
            {saving ? 'Đang mở...' : 'Mở ca'}
          </Button>
        </form>
        {error !== '' && <p className="mt-2 text-sm text-danger">{error}</p>}
      </section>
    )
  }

  let difference = 0
  const countedValue = Number(countedCash)
  if (countedCash.trim() !== '' && !isNaN(countedValue)) {
    difference = countedValue - shift.expectedCash
  }
  let differenceClass = 'font-mono text-heading'
  if (difference < 0) {
    differenceClass = 'font-mono text-danger'
  }
  if (difference > 0) {
    differenceClass = 'font-mono text-warning'
  }

  return (
    <section className="notch border border-line bg-card p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-display font-semibold uppercase tracking-wide text-heading">Ca đang mở</h2>
        <Link to={'/admin/shifts/' + shift.id} className="text-sm text-brand hover:underline">
          Xem phiếu trong ca
        </Link>
      </div>
      <p className="mb-3 text-sm text-muted">Mở lúc {formatDateTime(shift.openedAt)} bởi {shift.staffName}</p>
      <dl className="mb-4 grid gap-2 text-sm sm:grid-cols-3 lg:grid-cols-6">
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Tiền đầu ca</dt>
          <dd><Price value={shift.openingCash} /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Thu tiền mặt</dt>
          <dd><Price value={shift.cashTotal} className="text-success" /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Chi tiền mặt</dt>
          <dd><Price value={shift.cashRefundTotal} className="text-danger" /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Chuyển khoản</dt>
          <dd><Price value={shift.bankTotal} /></dd>
        </div>
        <div className="notch-sm border border-line bg-soft p-3">
          <dt className="text-muted">Số phiếu</dt>
          <dd className="font-mono font-semibold">{shift.receiptCount}</dd>
        </div>
        <div className="notch-sm border border-brand bg-soft p-3">
          <dt className="text-muted">Tiền mặt dự kiến</dt>
          <dd><Price value={shift.expectedCash} className="text-brand" /></dd>
        </div>
      </dl>
      <form onSubmit={handleClose} className="space-y-3 border-t border-line pt-4">
        <h3 className="font-display text-sm font-semibold uppercase tracking-wide text-heading">Chốt ca</h3>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor="counted-cash" className="mb-1 block text-sm font-semibold">
              Tiền mặt đếm được
            </label>
            <input
              id="counted-cash"
              type="number"
              min="0"
              className="input-field font-mono"
              value={countedCash}
              onChange={(event) => setCountedCash(event.target.value)}
            />
          </div>
          <div>
            <p className="mb-1 text-sm font-semibold">Chênh lệch</p>
            <p className={differenceClass}>{formatSignedPrice(difference)}</p>
          </div>
        </div>
        <div>
          <label htmlFor="close-note" className="mb-1 block text-sm font-semibold">
            Ghi chú {difference !== 0 ? '(bắt buộc vì bị lệch)' : ''}
          </label>
          <textarea id="close-note" rows={2} className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
        </div>
        {error !== '' && <p className="text-sm text-danger">{error}</p>}
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Đang chốt...' : 'Chốt ca'}
        </Button>
      </form>
    </section>
  )
}
