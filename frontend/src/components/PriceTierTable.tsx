import type { PriceTier } from '../types/product'
import { formatPrice } from '../utils/formatPrice'
import { findAppliedTier } from '../utils/priceTiers'

interface PriceTierTableProps {
  basePrice: number
  tiers: PriceTier[]
  quantity: number
}

export default function PriceTierTable({ basePrice, tiers, quantity }: PriceTierTableProps) {
  if (tiers.length === 0) {
    return null
  }
  const applied = findAppliedTier(tiers, quantity)
  const appliedMinQty = applied === null ? 1 : applied.minQty

  const rows: PriceTier[] = [{ minQty: 1, unitPrice: basePrice }]
  for (let i = 0; i < tiers.length; i++) {
    rows.push(tiers[i])
  }

  return (
    <div>
      <h2 className="mb-2 font-display text-sm font-semibold uppercase tracking-wide text-heading">Giá theo số lượng</h2>
      <table className="notch-sm w-full max-w-sm border-collapse border border-line bg-card text-sm">
        <thead>
          <tr className="border-b border-line bg-soft text-left text-muted">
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
                className={'row-glow border-b border-line ' + (isApplied ? 'bg-soft font-semibold text-accent' : '')}
              >
                <td className="p-2 font-mono">
                  {row.minQty}+{isApplied && <span className="ml-2 text-xs text-brand-2">(đang áp dụng)</span>}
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
