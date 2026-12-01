import { Link } from 'react-router-dom'
import type { PaymentReceipt } from '../../types/cash'
import { getReceiptAmountClass, getReceiptMethodLabel, getReceiptTypeLabel } from '../../utils/cashLabels'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'

interface ShiftReceiptsTableProps {
  receipts: PaymentReceipt[]
  showLinks: boolean
}

export default function ShiftReceiptsTable({ receipts, showLinks }: ShiftReceiptsTableProps) {
  if (receipts.length === 0) {
    return <p className="text-sm text-muted">Ca này chưa có phiếu nào.</p>
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr className="font-display text-xs uppercase tracking-wide text-muted">
            <th className="border-b border-line p-2">Mã phiếu</th>
            <th className="border-b border-line p-2">Thời gian</th>
            <th className="border-b border-line p-2">Đơn hàng</th>
            <th className="border-b border-line p-2">Loại</th>
            <th className="border-b border-line p-2">Hình thức</th>
            <th className="border-b border-line p-2 text-right">Số tiền</th>
            <th className="border-b border-line p-2">Ghi chú</th>
          </tr>
        </thead>
        <tbody>
          {receipts.map((receipt) => (
            <tr key={receipt.id}>
              <td className="border-b border-line p-2 font-mono">{receipt.code}</td>
              <td className="border-b border-line p-2 whitespace-nowrap">{formatDateTime(receipt.createdAt)}</td>
              <td className="border-b border-line p-2 font-mono">
                {showLinks && (
                  <Link to={'/admin/orders/' + receipt.orderId} className="text-brand hover:underline">
                    {receipt.orderCode}
                  </Link>
                )}
                {!showLinks && receipt.orderCode}
              </td>
              <td className="border-b border-line p-2">{getReceiptTypeLabel(receipt.type)}</td>
              <td className="border-b border-line p-2">{getReceiptMethodLabel(receipt.method)}</td>
              <td className={'border-b border-line p-2 text-right ' + getReceiptAmountClass(receipt)}>{formatPrice(receipt.amount)}</td>
              <td className="border-b border-line p-2 text-xs">
                {receipt.note}
                {receipt.cancelled && <span className="block text-danger">Đã hủy: {receipt.cancelReason}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
