import { SHOP_ADDRESS, SHOP_HOTLINE, SHOP_NAME } from '../../config/shopInfo'
import { getReceiptStatusLabel } from '../../api/receipts'
import type { StockReceipt } from '../../types/receipt'
import { formatDay } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'

function getLineName(name: string | null, newProductName: string | null): string {
  if (name !== null && name !== '') {
    return name
  }
  if (newProductName !== null) {
    return newProductName + ' (sản phẩm mới)'
  }
  return ''
}

export default function ReceiptPrintSheet({ receipt }: { receipt: StockReceipt }) {
  return (
    <div className="print-sheet hidden print:block">
      <div className="mb-4 flex items-start justify-between border-b border-line pb-3">
        <div>
          <p className="font-display text-2xl font-bold uppercase tracking-widest">{SHOP_NAME}</p>
          <p className="text-xs">{SHOP_ADDRESS}</p>
          <p className="text-xs">Hotline: {SHOP_HOTLINE}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-xl font-bold uppercase">Phiếu nhập kho</p>
          <p className="font-mono text-sm">{receipt.receiptCode}</p>
          <p className="text-xs">Trạng thái: {getReceiptStatusLabel(receipt.status)}</p>
        </div>
      </div>
      <div className="mb-4 grid grid-cols-2 gap-2 text-sm">
        <p>Nhà cung cấp: {receipt.supplierName === null ? '-' : receipt.supplierName}</p>
        <p>Ngày nhập: {formatDay(receipt.receivedDate)}</p>
        <p>Người lập: {receipt.createdBy === null ? '' : receipt.createdBy}</p>
        {receipt.orderCode !== null && <p>Đơn hàng: {receipt.orderCode}</p>}
      </div>
      <table className="w-full border-collapse text-left text-sm">
        <thead>
          <tr>
            <th className="border border-line p-2">#</th>
            <th className="border border-line p-2">SKU</th>
            <th className="border border-line p-2">Sản phẩm</th>
            <th className="border border-line p-2 text-right">SL</th>
            <th className="border border-line p-2 text-right">Giá nhập</th>
            <th className="border border-line p-2 text-right">Thành tiền</th>
          </tr>
        </thead>
        <tbody>
          {receipt.lines.map((line, index) => (
            <tr key={line.id}>
              <td className="border border-line p-2">{index + 1}</td>
              <td className="border border-line p-2 font-mono">{line.sku !== null ? line.sku : line.newProductSku}</td>
              <td className="border border-line p-2">{getLineName(line.name, line.newProductName)}</td>
              <td className="border border-line p-2 text-right font-mono">{line.quantity}</td>
              <td className="border border-line p-2 text-right font-mono">{formatPrice(line.purchasePrice)}</td>
              <td className="border border-line p-2 text-right font-mono">{formatPrice(line.lineTotal)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 text-right text-base font-bold">Tổng tiền nhập: {formatPrice(receipt.totalCost)}</p>
      {receipt.note !== null && receipt.note !== '' && <p className="mt-2 text-sm">Ghi chú: {receipt.note}</p>}
      <div className="mt-12 grid grid-cols-2 text-center text-sm">
        <p>Người giao hàng</p>
        <p>Người nhận hàng</p>
      </div>
    </div>
  )
}
