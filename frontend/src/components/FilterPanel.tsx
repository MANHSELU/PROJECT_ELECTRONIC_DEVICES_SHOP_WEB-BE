import { useEffect, useState } from 'react'
import type { ReactNode } from 'react'
import type { CategoryFilters } from '../types/product'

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

function FilterGroup({ title, children }: { title: string; children: ReactNode }) {
  return (
    <fieldset className="border-t border-line pt-4">
      <legend className="sr-only">{title}</legend>
      <p className="mb-2 font-display text-xs font-semibold uppercase tracking-widest text-heading" aria-hidden="true">
        {title}
      </p>
      {children}
    </fieldset>
  )
}

interface CheckRowProps {
  label: string
  count: number
  checked: boolean
  mono: boolean
  onChange: () => void
}

function CheckRow({ label, count, checked, mono, onChange }: CheckRowProps) {
  return (
    <label className="flex cursor-pointer items-center gap-2 py-1 text-sm text-ink hover:text-accent">
      <input type="checkbox" checked={checked} onChange={onChange} />
      <span className={'flex-1 ' + (mono ? 'font-mono' : '')}>{label}</span>
      <span className="font-mono text-xs text-muted">{count}</span>
    </label>
  )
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

  let minPlaceholder = 'Từ'
  let maxPlaceholder = 'Đến'
  if (props.filters && props.filters.priceRange) {
    minPlaceholder = String(props.filters.priceRange.min)
    maxPlaceholder = String(props.filters.priceRange.max)
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="flex items-center gap-2 font-display text-sm font-bold uppercase tracking-widest text-heading">
          <span className="h-4 w-1 bg-brand-gradient" aria-hidden="true" />
          Bộ lọc
        </p>
        <button type="button" onClick={props.onClear} className="text-xs text-muted underline-offset-4 hover:text-accent hover:underline">
          Xóa bộ lọc
        </button>
      </div>

      <label className="flex cursor-pointer items-center gap-2 text-sm text-ink hover:text-accent">
        <input type="checkbox" checked={props.inStock} onChange={(event) => props.onToggleInStock(event.target.checked)} />
        Chỉ hiện hàng còn
      </label>

      <FilterGroup title="Khoảng giá (₫)">
        <div className="flex items-center gap-1.5">
          <input
            type="number"
            min={0}
            value={minText}
            onChange={(event) => setMinText(event.target.value)}
            placeholder={minPlaceholder}
            aria-label="Giá thấp nhất"
            className="input-field h-9 min-w-0 px-2 py-1 font-mono text-xs"
          />
          <span className="text-muted" aria-hidden="true">–</span>
          <input
            type="number"
            min={0}
            value={maxText}
            onChange={(event) => setMaxText(event.target.value)}
            placeholder={maxPlaceholder}
            aria-label="Giá cao nhất"
            className="input-field h-9 min-w-0 px-2 py-1 font-mono text-xs"
          />
          <button
            type="button"
            onClick={() => props.onApplyPrice(minText, maxText)}
            className="btn btn-secondary h-9 shrink-0 px-3 py-0 text-xs"
          >
            Lọc
          </button>
        </div>
      </FilterGroup>

      {props.filters && props.filters.manufacturers.length > 0 && (
        <FilterGroup title="Hãng sản xuất">
          {props.filters.manufacturers.map((item) => (
            <CheckRow
              key={item.value}
              label={item.value}
              count={item.count}
              checked={props.manufacturers.includes(item.value)}
              mono={false}
              onChange={() => props.onToggleManufacturer(item.value)}
            />
          ))}
        </FilterGroup>
      )}

      {props.filters &&
        props.filters.attributes.map((attribute) => (
          <FilterGroup key={attribute.name} title={attribute.name}>
            {attribute.values.map((item) => (
              <CheckRow
                key={item.value}
                label={item.value}
                count={item.count}
                checked={isAttributeChecked(attribute.name, item.value)}
                mono={true}
                onChange={() => props.onToggleAttribute(attribute.name, item.value)}
              />
            ))}
          </FilterGroup>
        ))}
    </div>
  )
}
