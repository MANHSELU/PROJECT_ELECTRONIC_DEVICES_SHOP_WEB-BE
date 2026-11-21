import { useEffect, useState } from 'react'
import type { CategoryFilters } from '../types/product'
import Button from './Button'

interface FilterPanelProps {
  filters: CategoryFilters | null
  manufacturers: string[]
  attributes: Record<string, string[]>
  minPrice: string
  maxPrice: string
  inStock: boolean
  onToggleManufacturer: (value: string) => void
  onToggleAttribute: (name: string, value: string) => void
  onApplyPrice: (min: string, max: string) => void
  onToggleInStock: (checked: boolean) => void
  onClear: () => void
}

export default function FilterPanel(props: FilterPanelProps) {
  const [minText, setMinText] = useState<string>(props.minPrice)
  const [maxText, setMaxText] = useState<string>(props.maxPrice)

  useEffect(() => {
    setMinText(props.minPrice)
    setMaxText(props.maxPrice)
  }, [props.minPrice, props.maxPrice])

  function isAttributeChecked(name: string, value: string): boolean {
    const list = props.attributes[name]
    if (list === undefined) {
      return false
    }
    return list.includes(value)
  }

  return (
    <div className="space-y-5">
      <label className="flex items-center gap-2 text-sm text-ink">
        <input type="checkbox" checked={props.inStock} onChange={(event) => props.onToggleInStock(event.target.checked)} />
        Chỉ hiện hàng còn
      </label>

      <fieldset>
        <legend className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Giá (₫)</legend>
        <div className="flex items-center gap-2">
          <input
            type="number"
            min={0}
            value={minText}
            onChange={(event) => setMinText(event.target.value)}
            placeholder={props.filters && props.filters.priceRange ? String(props.filters.priceRange.min) : 'Từ'}
            aria-label="Giá thấp nhất"
            className="input-field font-mono text-sm"
          />
          <span>-</span>
          <input
            type="number"
            min={0}
            value={maxText}
            onChange={(event) => setMaxText(event.target.value)}
            placeholder={props.filters && props.filters.priceRange ? String(props.filters.priceRange.max) : 'Đến'}
            aria-label="Giá cao nhất"
            className="input-field font-mono text-sm"
          />
        </div>
        <Button type="button" className="mt-2 w-full" onClick={() => props.onApplyPrice(minText, maxText)}>
          Áp dụng giá
        </Button>
      </fieldset>

      {props.filters && props.filters.manufacturers.length > 0 && (
        <fieldset>
          <legend className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Hãng sản xuất</legend>
          {props.filters.manufacturers.map((item) => (
            <label key={item.value} className="flex items-center gap-2 py-0.5 text-sm text-ink hover:text-accent">
              <input
                type="checkbox"
                checked={props.manufacturers.includes(item.value)}
                onChange={() => props.onToggleManufacturer(item.value)}
              />
              <span>{item.value}</span>
              <span className="font-mono text-xs text-muted">({item.count})</span>
            </label>
          ))}
        </fieldset>
      )}

      {props.filters &&
        props.filters.attributes.map((attribute) => (
          <fieldset key={attribute.name}>
            <legend className="mb-2 font-display font-bold uppercase tracking-wide text-heading">{attribute.name}</legend>
            {attribute.values.map((item) => (
              <label key={item.value} className="flex items-center gap-2 py-0.5 text-sm text-ink hover:text-accent">
                <input
                  type="checkbox"
                  checked={isAttributeChecked(attribute.name, item.value)}
                  onChange={() => props.onToggleAttribute(attribute.name, item.value)}
                />
                <span className="font-mono">{item.value}</span>
                <span className="font-mono text-xs text-muted">({item.count})</span>
              </label>
            ))}
          </fieldset>
        ))}

      <Button type="button" className="w-full" onClick={props.onClear}>
        Xóa bộ lọc
      </Button>
    </div>
  )
}
