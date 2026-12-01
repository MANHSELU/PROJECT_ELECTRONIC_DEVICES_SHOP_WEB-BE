import { SHOP_ADDRESS, SHOP_HOTLINE, SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../config/shopInfo'
import type { WarrantyTicket } from '../types/warranty'
import { formatDateTime } from '../utils/formatDate'
import { getWarrantyBadgeText } from '../utils/warrantyLabels'

interface WarrantySheetProps {
  ticket: WarrantyTicket
  copyLabel: string
}

function showText(value: string | null): string {
  if (value === null || value === '') {
    return '-'
  }
  return value
}

export default function WarrantySheet({ ticket, copyLabel }: WarrantySheetProps) {
  return (
    <div className="print-sheet notch mx-auto w-full max-w-[210mm] border border-line bg-card p-6 text-sm text-ink">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-3">
        <div>
          <p className="font-display text-2xl font-bold uppercase tracking-widest">
            <span className="text-brand">{SHOP_NAME_FIRST}</span>
            <span className="text-heading">{SHOP_NAME_SECOND}</span>
          </p>
          <p className="text-xs text-muted">{SHOP_ADDRESS}</p>
          <p className="text-xs text-muted">Hotline: {SHOP_HOTLINE}</p>
        </div>
        <div className="text-right">
          <p className="font-display text-lg font-bold uppercase tracking-wide text-heading">Phiếu tiếp nhận bảo hành</p>
          <p className="font-mono text-brand">{ticket.code}</p>
          <p className="text-xs text-muted">Ngày nhận: {formatDateTime(ticket.receivedAt)}</p>
          <p className="text-xs italic text-muted">{copyLabel}</p>
        </div>
      </div>

      <div className="grid gap-x-6 gap-y-1 sm:grid-cols-2 print:grid-cols-2">
        <p>
          <span className="text-muted">Khách hàng: </span>
          <span className="font-semibold">{ticket.customerName}</span>
        </p>
        <p>
          <span className="text-muted">Số điện thoại: </span>
          <span className="font-mono">{ticket.customerPhone}</span>
        </p>
        <p>
          <span className="text-muted">Sản phẩm: </span>
          <span className="font-semibold">{ticket.productName}</span>
        </p>
        <p>
          <span className="text-muted">Serial: </span>
          <span className="font-mono">{showText(ticket.serialNumber)}</span>
        </p>
        <p>
          <span className="text-muted">Đơn mua: </span>
          <span className="font-mono">{showText(ticket.orderCode)}</span>
        </p>
        <p>
          <span className="text-muted">Bảo hành: </span>
          {getWarrantyBadgeText(ticket.inWarranty)}
          {ticket.warrantyUntil !== null && ' (đến ' + formatDateTime(ticket.warrantyUntil) + ')'}
        </p>
        <p className="sm:col-span-2 print:col-span-2">
          <span className="text-muted">Lỗi khách báo: </span>
          {showText(ticket.issueDescription)}
        </p>
        <p>
          <span className="text-muted">Phụ kiện kèm theo: </span>
          {showText(ticket.accessories)}
        </p>
        <p>
          <span className="text-muted">Tình trạng bên ngoài: </span>
          {showText(ticket.physicalCondition)}
        </p>
      </div>

      <p className="mt-3 text-xs text-muted">
        Quý khách vui lòng mang theo phiếu này khi nhận lại sản phẩm. Cửa hàng không chịu trách nhiệm với dữ liệu lưu trong
        thiết bị. Mọi thắc mắc xin liên hệ {SHOP_HOTLINE}.
      </p>

      <div className="mt-4 grid grid-cols-2 text-center">
        <div>
          <p className="font-semibold">Khách hàng</p>
          <p className="text-xs italic text-muted">(Ký, ghi rõ họ tên)</p>
          <div className="h-16"></div>
          <p>{ticket.customerName}</p>
        </div>
        <div>
          <p className="font-semibold">Nhân viên tiếp nhận</p>
          <p className="text-xs italic text-muted">(Ký, ghi rõ họ tên)</p>
          <div className="h-16"></div>
          <p>{showText(ticket.createdBy)}</p>
        </div>
      </div>
    </div>
  )
}
