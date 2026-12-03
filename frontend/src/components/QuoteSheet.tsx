import { getAvailabilityLabel } from '../api/quotes'
import { SHOP_ADDRESS, SHOP_EMAIL, SHOP_HOTLINE, SHOP_NAME_FIRST, SHOP_NAME_SECOND } from '../config/shopInfo'
import type { PublicQuote } from '../types/quote'
import { formatDateTime } from '../utils/formatDate'
import { formatPrice } from '../utils/formatPrice'
import ProductThumb from './ProductThumb'

interface QuoteSheetProps {
  quote: PublicQuote
}

export default function QuoteSheet({ quote }: QuoteSheetProps) {
  let updatedText = ''
  if (quote.updatedAt !== null && quote.updatedAt !== quote.createdAt) {
    updatedText = formatDateTime(quote.updatedAt)
  }

  return (
    <div className="print-sheet notch mx-auto w-full max-w-[210mm] border border-line bg-card p-6 text-ink md:p-10">
      <div className="mb-6 flex flex-wrap items-start justify-between gap-4 border-b border-line pb-4">
        <div>
          <p className="font-display text-3xl font-bold uppercase tracking-widest">
            <span className="text-brand">{SHOP_NAME_FIRST}</span>
            <span className="text-heading">{SHOP_NAME_SECOND}</span>
          </p>
          <p className="mt-1 text-xs text-muted">{SHOP_ADDRESS}</p>
          <p className="text-xs text-muted">
            Hotline: {SHOP_HOTLINE} · Email: {SHOP_EMAIL}
          </p>
        </div>
        <div className="text-right">
          <p className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Báo giá</p>
          <p className="font-mono text-sm text-brand">{quote.quoteCode}</p>
          <p className="text-xs text-muted">Ngày lập: {formatDateTime(quote.createdAt)}</p>
          {updatedText !== '' && <p className="text-xs text-muted">Cập nhật lúc: {updatedText}</p>}
        </div>
      </div>

      <div className="mb-6 grid gap-2 text-sm sm:grid-cols-2">
        <div>
          <p className="font-display text-xs uppercase tracking-wide text-muted">Khách hàng</p>
          <p className="font-semibold text-heading">{quote.customerName}</p>
          {quote.customerPhone !== null && <p className="font-mono">{quote.customerPhone}</p>}
          {quote.customerNote !== null && quote.customerNote !== '' && <p className="text-muted">{quote.customerNote}</p>}
        </div>
        <div className="sm:text-right">
          <p className="font-display text-xs uppercase tracking-wide text-muted">Hiệu lực đến</p>
          <p className="font-semibold text-heading">{quote.validUntil === null ? '-' : formatDateTime(quote.validUntil)}</p>
          {quote.expired && <p className="font-semibold text-danger">Đã hết hạn</p>}
        </div>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="font-display text-xs uppercase tracking-wide text-muted">
              <th className="border-b border-line p-2">#</th>
              <th className="border-b border-line p-2">Sản phẩm</th>
              <th className="border-b border-line p-2 text-right">SL</th>
              <th className="border-b border-line p-2 text-right">Đơn giá</th>
              <th className="border-b border-line p-2 text-right">Thành tiền</th>
              <th className="border-b border-line p-2">Bảo hành</th>
              <th className="border-b border-line p-2">Tình trạng</th>
            </tr>
          </thead>
          <tbody>
            {quote.lines.map((line, index) => (
              <tr key={index} className="align-top">
                <td className="border-b border-line p-2 font-mono">{index + 1}</td>
                <td className="border-b border-line p-2">
                  <div className="flex items-start gap-2">
                    <ProductThumb url={line.imageUrl} alt={line.name} size={48} />
                    <div className="min-w-0">
                      <p className="font-semibold text-heading">{line.name}</p>
                      {line.spec !== null && line.spec !== '' && <p className="whitespace-pre-line text-xs text-muted">{line.spec}</p>}
                      {line.note !== null && line.note !== '' && <p className="text-xs italic text-muted">{line.note}</p>}
                    </div>
                  </div>
                </td>
                <td className="border-b border-line p-2 text-right font-mono">{line.quantity}</td>
                <td className="border-b border-line p-2 text-right font-mono">{formatPrice(line.unitPrice)}</td>
                <td className="border-b border-line p-2 text-right font-mono">{formatPrice(line.lineTotal)}</td>
                <td className="border-b border-line p-2">{line.warrantyMonths === null ? '' : line.warrantyMonths + ' tháng'}</td>
                <td className="border-b border-line p-2 text-xs">{getAvailabilityLabel(line.availability)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="mt-4 flex justify-end">
        <p className="font-display text-xl font-bold text-heading">
          Tổng cộng: <span className="font-mono text-brand">{formatPrice(quote.subtotal)}</span>
        </p>
      </div>

      <div className="mt-8 border-t border-line pt-4 text-xs text-muted">
        <p>Tình trạng hàng chỉ để tham khảo tại thời điểm báo giá, không giữ hàng.</p>
        <p>Báo giá có hiệu lực đến {quote.validUntil === null ? '-' : formatDateTime(quote.validUntil)}. Mọi thắc mắc xin liên hệ {SHOP_HOTLINE}.</p>
      </div>
    </div>
  )
}
