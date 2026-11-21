import type { PriceTier } from '../types/product'
import { formatPrice } from '../utils/formatPrice'
import { findAppliedTier } from '../utils/priceTiers'

interface PriceTierTableProps {
  basePrice: number
  tiers: PriceTier[]
  quantity: number
}

// Bảng "Giá theo số lượng": tô đậm dòng đang áp dụng cho số lượng đã chọn
export default function PriceTierTable({ basePrice, tiers, quantity }: PriceTierTableProps) {
  if (tiers.length === 0) {
    return null
  }
  const applied = findAppliedTier(tiers, quantity)
  const appliedMinQty = applied === null ? 1 : applied.minQty

  // Dòng đầu là giá gốc (từ 1 sản phẩm), sau đó là các bậc
  const rows: PriceTier[] = [{ minQty: 1, unitPrice: basePrice }]
  for (let i = 0; i < tiers.length; i++) {
    rows.push(tiers[i])
  }

  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-navy">Giá theo số lượng</h2>
      <table className="w-full max-w-sm border-collapse bg-white text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-left text-muted">
            <th className="p-2">Từ số lượng</th>
            <th className="p-2 text-right">Đơn giá</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const isApplied = row.minQty === appliedMinQty
            return (
              <tr
                key={row.minQty}
                className={'border-b border-slate-100 ' + (isApplied ? 'bg-slate-100 font-semibold text-navy' : '')}
              >
                <td className="p-2 font-mono">
                  {row.minQty}+{isApplied && <span className="ml-2 text-xs">(đang áp dụng)</span>}
                </td>
                <td className="p-2 text-right font-mono">{formatPrice(row.unitPrice)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
