import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getProductDetail } from '../api/catalog'
import { getFavourites, toggleFavourite } from '../api/social'
import AddToCartButton from '../components/AddToCartButton'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ImageGallery from '../components/ImageGallery'
import Price from '../components/Price'
import PriceTierTable from '../components/PriceTierTable'
import ReviewSection from '../components/ReviewSection'
import Skeleton from '../components/Skeleton'
import StockBadge from '../components/StockBadge'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import type { ProductDetail } from '../types/product'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { formatPrice } from '../utils/formatPrice'
import { getAppliedPrice } from '../utils/priceTiers'

export default function ProductDetailPage() {
  const params = useParams()
  const productId = Number(params.id)
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const redirectOn401 = useRedirectOn401()

  const [product, setProduct] = useState<ProductDetail | null>(null)
  const [error, setError] = useState<string>('')
  const [quantity, setQuantity] = useState<number>(1)
  const [isFavourite, setIsFavourite] = useState<boolean>(false)

  // Tải chi tiết sản phẩm
  useEffect(() => {
    setProduct(null)
    setError('')
    getProductDetail(productId)
      .then((data) => {
        setProduct(data)
        setQuantity(data.minOrderQty > 0 ? data.minOrderQty : 1)
      })
      .catch((err) => setError(getErrorText(err)))
  }, [productId])

  // Kiểm tra sản phẩm đã được yêu thích chưa (chỉ khi đã đăng nhập)
  useEffect(() => {
    setIsFavourite(false)
    if (user === null) {
      return
    }
    getFavourites()
      .then((list) => {
        for (const item of list) {
          if (item.id === productId) {
            setIsFavourite(true)
          }
        }
      })
      .catch(() => setIsFavourite(false))
  }, [user, productId])

  async function handleFavourite() {
    if (user === null) {
      navigate('/common/login')
      return
    }
    try {
      const data = await toggleFavourite(productId)
      setIsFavourite(data.favourite)
      showToast('success', data.favourite ? 'Đã thêm vào yêu thích' : 'Đã bỏ khỏi yêu thích')
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
  }

  if (error !== '') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Alert type="error" text={error} />
        <Link to="/products" className="text-info underline">
          Quay lại danh sách
        </Link>
      </div>
    )
  }

  if (product === null) {
    return (
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
        <Skeleton className="aspect-square" />
        <div className="space-y-3">
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-6 w-1/3" />
          <Skeleton className="h-24" />
        </div>
      </div>
    )
  }

  const minQty = product.minOrderQty > 0 ? product.minOrderQty : 1
  const maxQty = product.quantity
  const outOfStock = product.stockStatus === 'OUT_OF_STOCK' || maxQty < minQty

  // Giữ số lượng trong khoảng cho phép
  function changeQuantity(value: number) {
    let next = value
    if (Number.isNaN(next) || next < minQty) {
      next = minQty
    }
    if (next > maxQty) {
      next = maxQty
    }
    setQuantity(next)
  }

  // Đơn giá áp dụng và tổng tiền theo số lượng đang chọn
  const tiers = product.priceTiers ?? []
  const appliedPrice = getAppliedPrice(product.price, tiers, quantity)
  const totalPrice = appliedPrice * quantity

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <nav className="mb-4 text-sm text-muted" aria-label="Đường dẫn">
        <Link to="/" className="hover:underline">
          Trang chủ
        </Link>
        {product.breadcrumb.map((item) => (
          <span key={item.id}>
            {' / '}
            <Link to={'/products?categoryId=' + item.id} className="hover:underline">
              {item.name}
            </Link>
          </span>
        ))}
      </nav>

      <div className="grid gap-8 md:grid-cols-2">
        <ImageGallery images={product.images} name={product.name} />

        <div className="space-y-4">
          <h1 className="text-2xl font-bold text-navy">{product.name}</h1>
          <p className="font-mono text-sm text-muted">
            Mã linh kiện: <span className="text-ink">{product.partNumber}</span> | SKU: {product.sku}
          </p>
          <Price value={product.price} className="block text-3xl text-navy" />
          <div className="flex items-center gap-3">
            <StockBadge status={product.stockStatus} />
            <span className="font-mono text-sm text-muted">Còn {product.quantity}</span>
          </div>
          <p className="text-sm text-muted">
            Đặt tối thiểu (MOQ): <span className="font-mono">{minQty}</span>
          </p>
          <PriceTierTable basePrice={product.price} tiers={tiers} quantity={quantity} />
          <p className="text-sm">
            Đơn giá áp dụng: <span className="font-mono font-semibold">{formatPrice(appliedPrice)}</span> | Tạm tính:{' '}
            <span className="font-mono font-semibold text-navy">{formatPrice(totalPrice)}</span>
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm">
              Số lượng
              <input
                type="number"
                min={minQty}
                max={maxQty}
                value={quantity}
                disabled={outOfStock}
                onChange={(event) => setQuantity(Number(event.target.value))}
                onBlur={() => changeQuantity(quantity)}
                className="input-field w-24 font-mono"
              />
            </label>
            <AddToCartButton productId={product.id} quantity={quantity} disabled={outOfStock} />
            <Button type="button" onClick={handleFavourite} aria-pressed={isFavourite}>
              {isFavourite ? 'Bỏ yêu thích' : 'Yêu thích'}
            </Button>
          </div>

          {product.datasheetUrl && (
            <a href={product.datasheetUrl} target="_blank" rel="noreferrer" className="inline-block text-info underline">
              Xem datasheet
            </a>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-3 text-xl font-bold text-navy">Thông số kỹ thuật</h2>
        <table className="w-full max-w-2xl border-collapse bg-white text-sm">
          <tbody>
            <tr className="border-b border-slate-200">
              <th className="w-1/3 p-2 text-left font-semibold">Mã linh kiện</th>
              <td className="p-2 font-mono">{product.partNumber}</td>
            </tr>
            {product.manufacturer && (
              <tr className="border-b border-slate-200">
                <th className="p-2 text-left font-semibold">Hãng sản xuất</th>
                <td className="p-2">{product.manufacturer}</td>
              </tr>
            )}
            {product.packageType && (
              <tr className="border-b border-slate-200">
                <th className="p-2 text-left font-semibold">Kiểu chân / package</th>
                <td className="p-2 font-mono">{product.packageType}</td>
              </tr>
            )}
            {product.attributes.map((attribute) => (
              <tr key={attribute.name} className="border-b border-slate-200">
                <th className="p-2 text-left font-semibold">{attribute.name}</th>
                <td className="p-2 font-mono">
                  {attribute.value} {attribute.unit ?? ''}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      {product.description && (
        <section className="mt-8">
          <h2 className="mb-3 text-xl font-bold text-navy">Mô tả</h2>
          <p className="max-w-3xl whitespace-pre-line text-ink">{product.description}</p>
        </section>
      )}

      <ReviewSection productId={product.id} />
    </div>
  )
}
