import type { CashShift } from '../../types/cash'
import { formatSignedPrice } from '../../utils/cashLabels'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'

interface ShiftSummaryProps {
  shift: CashShift
}

export default function ShiftSummary({ shift }: ShiftSummaryProps) {
  let countedText = '-'
  if (shift.countedCash !== null) {
    countedText = formatPrice(shift.countedCash)
  }
  let differenceText = '-'
  if (shift.difference !== null) {
    differenceText = formatSignedPrice(shift.difference)
  }
  let closedText = 'Đang mở'
  if (shift.closedAt !== null) {
    closedText = formatDateTime(shift.closedAt)
  }
  return (
    <dl className="grid gap-x-6 gap-y-1 text-sm sm:grid-cols-2">
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Nhân viên</dt>
        <dd className="font-semibold text-heading">{shift.staffName}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Số phiếu</dt>
        <dd className="font-mono">{shift.receiptCount}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Mở ca</dt>
        <dd>{formatDateTime(shift.openedAt)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Chốt ca</dt>
        <dd>{closedText}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Tiền đầu ca</dt>
        <dd className="font-mono">{formatPrice(shift.openingCash)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Thu tiền mặt</dt>
        <dd className="font-mono">{formatPrice(shift.cashTotal)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Chi tiền mặt (hoàn tiền)</dt>
        <dd className="font-mono">{formatPrice(shift.cashRefundTotal)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Thu chuyển khoản</dt>
        <dd className="font-mono">{formatPrice(shift.bankTotal)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="text-muted">Tổng hoàn tiền</dt>
        <dd className="font-mono">{formatPrice(shift.refundTotal)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="font-semibold text-heading">Tiền mặt dự kiến</dt>
        <dd className="font-mono font-semibold">{formatPrice(shift.expectedCash)}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="font-semibold text-heading">Tiền mặt đếm được</dt>
        <dd className="font-mono font-semibold">{countedText}</dd>
      </div>
      <div className="flex justify-between border-b border-line py-1">
        <dt className="font-semibold text-heading">Chênh lệch</dt>
        <dd className="font-mono font-semibold">{differenceText}</dd>
      </div>
      {shift.note !== null && shift.note !== '' && (
        <div className="py-1 sm:col-span-2">
          <dt className="text-muted">Ghi chú</dt>
          <dd className="whitespace-pre-line">{shift.note}</dd>
        </div>
      )}
    </dl>
  )
}
