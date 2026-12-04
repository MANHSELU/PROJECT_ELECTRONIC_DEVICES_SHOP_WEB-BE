import { useEffect, useState } from 'react'
import { getAdminProducts } from '../../api/admin'
import type { AdminProductItem } from '../../types/admin'
import { getErrorText } from '../../utils/errors'
import { formatPrice } from '../../utils/formatPrice'
import { checkQuantity, MAX_SALE_QUANTITY } from '../../utils/validation'
import Button from '../Button'
import ProductThumb from '../ProductThumb'

interface ProductPickerDialogProps {
  addedIds: number[]
  onPick: (product: AdminProductItem, quantity: string) => void
  onClose: () => void
}

const RESULT_SIZE = 20

export default function ProductPickerDialog({ addedIds, onPick, onClose }: ProductPickerDialogProps) {
  const [keyword, setKeyword] = useState<string>('')
  const [results, setResults] = useState<AdminProductItem[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  const [quantities, setQuantities] = useState<Record<number, string>>({})

  function getQuantity(productId: number): string {
    const value = quantities[productId]
    if (value === undefined) {
      return '1'
    }
    return value
  }

  function changeQuantity(productId: number, value: string) {
    setQuantities({ ...quantities, [productId]: value })
  }

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const data = await getAdminProducts(0, RESULT_SIZE, keyword.trim(), '')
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

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="product-dialog-title"
        className="notch flex h-[80vh] w-full max-w-3xl flex-col border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="product-dialog-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            Thêm sản phẩm
          </h2>
          <button type="button" className="px-2 text-xl text-muted hover:text-heading" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </div>
        <input
          type="search"
          className="input-field mb-3"
          placeholder="Tìm theo tên hoặc mã SKU..."
          aria-label="Tìm sản phẩm"
          autoComplete="off"
          autoFocus
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <div className="min-h-0 flex-1 overflow-auto border border-line">
          {loading && <p className="p-3 text-sm text-muted">Đang tải...</p>}
          {error !== '' && <p className="p-3 text-sm text-danger">{error}</p>}
          {!loading && error === '' && results.length === 0 && <p className="p-3 text-sm text-muted">Không tìm thấy sản phẩm phù hợp.</p>}
          {!loading &&
            results.map((product) => {
              const added = addedIds.includes(product.id)
              const quantity = getQuantity(product.id)
              const quantityValid = checkQuantity(quantity) === ''
              return (
                <div key={product.id} className="flex items-center gap-3 border-b border-line px-3 py-2 text-sm">
                  <ProductThumb url={product.thumbnail} alt={product.name} size={64} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold text-heading">{product.name}</p>
                    <p className="font-mono text-xs text-muted">
                      {product.sku}
                      {!product.isActive && ' · Đang ẩn'}
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p className="font-mono text-brand">{formatPrice(product.price)}</p>
                    {product.quantity > 0 && <p className="font-mono text-xs text-success">Tồn: {product.quantity}</p>}
                    {product.quantity <= 0 && <p className="font-mono text-xs text-warning">Hết hàng, đặt NCC</p>}
                  </div>
                  <input
                    type="number"
                    min="1"
                    max={MAX_SALE_QUANTITY}
                    className="input-field h-11 w-20 shrink-0 font-mono"
                    aria-label={'Số lượng ' + product.name}
                    value={quantity}
                    disabled={added}
                    onChange={(event) => changeQuantity(product.id, event.target.value)}
                  />
                  <Button type="button" className="h-11 w-24 shrink-0" onClick={() => onPick(product, quantity)} disabled={added || !quantityValid}>
                    {added ? 'Đã thêm' : 'Thêm'}
                  </Button>
                </div>
              )
            })}
        </div>
        <div className="mt-3 flex items-center justify-between gap-2">
          <p className="text-xs text-muted">Chọn số lượng rồi bấm Thêm. Đơn giá sửa ở bảng bên ngoài.</p>
          <Button type="button" variant="primary" onClick={onClose}>
            Xong
          </Button>
        </div>
      </div>
    </div>
  )
}
