import { useEffect, useState } from 'react'
import { getAdminProducts } from '../../api/admin'
import type { AdminProductItem } from '../../types/admin'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import ProductThumb from '../ProductThumb'

interface ProductPickerProps {
  onPick: (product: AdminProductItem) => void
  label?: string
  disabled?: boolean
}

const RESULT_SIZE = 8

export default function ProductPicker({ onPick, label = 'Thêm sản phẩm có sẵn', disabled = false }: ProductPickerProps) {
  const [keyword, setKeyword] = useState<string>('')
  const [results, setResults] = useState<AdminProductItem[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    const text = keyword.trim()
    if (text === '') {
      setResults([])
      setError('')
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const data = await getAdminProducts(0, RESULT_SIZE, text, '')
        if (!cancelled) {
          setResults(data.content)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorText(err))
        }
      }
      if (!cancelled) {
        setLoading(false)
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [keyword])

  function handlePick(product: AdminProductItem) {
    onPick(product)
    setKeyword('')
    setResults([])
  }

  return (
    <div className="relative">
      <label htmlFor="product-picker-input" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
        {label}
      </label>
      <input
        id="product-picker-input"
        type="search"
        className="input-field"
        placeholder="Gõ tên hoặc mã SKU sản phẩm..."
        autoComplete="off"
        disabled={disabled}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      {keyword.trim() !== '' && (
        <div className="notch absolute left-0 right-0 z-30 mt-1 max-h-80 overflow-auto border border-line bg-soft shadow-xl">
          {loading && <p className="p-3 text-sm text-muted">Đang tìm...</p>}
          {error !== '' && <p className="p-3 text-sm text-danger">{error}</p>}
          {!loading && error === '' && results.length === 0 && <p className="p-3 text-sm text-muted">Không tìm thấy sản phẩm phù hợp.</p>}
          {results.map((product) => (
            <button
              key={product.id}
              type="button"
              onClick={() => handlePick(product)}
              className="flex w-full items-center gap-3 border-b border-line px-3 py-2 text-left text-sm hover:bg-card"
            >
              <ProductThumb url={product.thumbnail} alt={product.name} size={48} />
              <span className="min-w-0 flex-1">
                <span className="block truncate font-semibold text-heading">{product.name}</span>
                <span className="font-mono text-xs text-muted">
                  {product.sku}
                  {!product.isActive && ' · Đang ẩn'}
                </span>
              </span>
              <span className="shrink-0 text-right">
                <span className="block font-mono text-brand">{formatPrice(product.price)}</span>
                {product.quantity > 0 && <span className="font-mono text-xs text-success">Tồn: {product.quantity}</span>}
                {product.quantity <= 0 && <span className="font-mono text-xs text-danger">Hết hàng</span>}
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
