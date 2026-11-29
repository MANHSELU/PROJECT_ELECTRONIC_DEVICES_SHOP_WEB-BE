import Button from '../Button'

export interface TierRow {
  minQty: string
  unitPrice: string
}

interface PriceTierEditorProps {
  rows: TierRow[]
  onChange: (rows: TierRow[]) => void
  readOnly?: boolean
}

export function validateTiers(rows: TierRow[], basePrice: number): string[] {
  const list: string[] = []
  const used: number[] = []
  const parsed: { minQty: number; unitPrice: number }[] = []
  for (let i = 0; i < rows.length; i++) {
    const minQty = Number(rows[i].minQty)
    const unitPrice = Number(rows[i].unitPrice)
    const label = 'Bậc giá dòng ' + (i + 1)
    if (rows[i].minQty.trim() === '' || !Number.isInteger(minQty) || minQty < 2) {
      list.push(label + ': số lượng từ phải là số nguyên >= 2')
      continue
    }
    if (rows[i].unitPrice.trim() === '' || isNaN(unitPrice) || unitPrice <= 0) {
      list.push(label + ': đơn giá phải lớn hơn 0')
      continue
    }
    if (used.includes(minQty)) {
      list.push(label + ': số lượng ' + minQty + ' bị trùng')
      continue
    }
    if (!isNaN(basePrice) && basePrice > 0 && unitPrice >= basePrice) {
      list.push(label + ': đơn giá phải nhỏ hơn giá gốc')
    }
    used.push(minQty)
    parsed.push({ minQty: minQty, unitPrice: unitPrice })
  }
  for (let i = 0; i < parsed.length; i++) {
    for (let j = 0; j < parsed.length; j++) {
      if (parsed[j].minQty > parsed[i].minQty && parsed[j].unitPrice >= parsed[i].unitPrice) {
        list.push('Số lượng ' + parsed[j].minQty + ' phải có giá thấp hơn số lượng ' + parsed[i].minQty)
      }
    }
  }
  return list
}

export default function PriceTierEditor({ rows, onChange, readOnly = false }: PriceTierEditorProps) {
  function addRow() {
    onChange([...rows, { minQty: '', unitPrice: '' }])
  }

  function changeRow(index: number, field: 'minQty' | 'unitPrice', text: string) {
    const list = rows.map((item) => item)
    list[index] = { ...list[index], [field]: text }
    onChange(list)
  }

  function removeRow(index: number) {
    const list: TierRow[] = []
    for (let i = 0; i < rows.length; i++) {
      if (i !== index) {
        list.push(rows[i])
      }
    }
    onChange(list)
  }

  return (
    <fieldset disabled={readOnly}>
      <legend className="mb-2 font-display text-sm font-semibold uppercase tracking-wide text-heading">Giá theo số lượng (tùy chọn)</legend>
      {rows.length === 0 && <p className="mb-2 text-sm text-muted">Chưa có bậc giá nào.</p>}
      {rows.map((row, index) => (
        <div key={index} className="mb-2 flex flex-wrap gap-2">
          <input
            type="number"
            min={2}
            aria-label={'Từ số lượng, bậc ' + (index + 1)}
            className="input-field w-40 font-mono"
            placeholder="Từ SL (>= 2)"
            value={row.minQty}
            onChange={(e) => changeRow(index, 'minQty', e.target.value)}
          />
          <input
            type="number"
            min={0}
            aria-label={'Đơn giá, bậc ' + (index + 1)}
            className="input-field w-48 font-mono"
            placeholder="Đơn giá (VND)"
            value={row.unitPrice}
            onChange={(e) => changeRow(index, 'unitPrice', e.target.value)}
          />
          {!readOnly && (
            <button type="button" className="notch-sm px-2 py-2 text-danger hover:bg-danger/10" onClick={() => removeRow(index)}>
              Xóa dòng
            </button>
          )}
        </div>
      ))}
      {!readOnly && (
        <Button type="button" onClick={addRow}>
          Thêm bậc giá
        </Button>
      )}
      {readOnly && <p className="text-xs text-muted">Chỉ quản trị viên được sửa bậc giá.</p>}
    </fieldset>
  )
}
