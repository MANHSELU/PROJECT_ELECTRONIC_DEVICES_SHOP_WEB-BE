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
import PurchaseInfo from '../components/PurchaseInfo'
import RelatedProducts from '../components/RelatedProducts'
import ReviewSection from '../components/ReviewSection'
import Skeleton from '../components/Skeleton'
import StockBadge from '../components/StockBadge'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { usePageTitle } from '../hooks/usePageTitle'
import type { ProductDetail } from '../types/product'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { formatPrice } from '../utils/formatPrice'
import { getAppliedPrice } from '../utils/priceTiers'
import { addRecentlyViewed } from '../utils/recentlyViewed'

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

  useEffect(() => {
    setProduct(null)
    setError('')
    getProductDetail(productId)
      .then((data) => {
        setProduct(data)
        addRecentlyViewed(data)
        setQuantity(data.minOrderQty > 0 ? data.minOrderQty : 1)
      })
      .catch((err) => setError(getErrorText(err)))
  }, [productId])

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

  usePageTitle(product === null ? '' : product.name)

  if (error !== '') {
    return (
      <div className="mx-auto max-w-6xl px-4 py-8">
        <Alert type="error" text={error} />
        <Link to="/products" className="text-accent underline">
          Quay lại danh sách
        </Link>
      </div>
    )
  }

  if (product === null) {
    return (
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-8 md:grid-cols-2">
        <Skeleton className="notch aspect-square" />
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
          <h1 className="font-display text-2xl font-bold tracking-wide text-heading md:text-3xl">{product.name}</h1>
          <p className="font-mono text-sm text-muted">
            SKU: <span className="text-heading">{product.sku}</span>
            {product.manufacturer && <span> | Hãng: {product.manufacturer}</span>}
          </p>
          <Price value={product.price} className="text-gradient block text-4xl" />
          <div className="flex items-center gap-3">
            <StockBadge status={product.stockStatus} />
            <span className="font-mono text-sm text-muted">Còn {product.quantity}</span>
          </div>
          {minQty > 1 && <p className="text-sm text-muted">Mua tối thiểu {minQty} sản phẩm.</p>}
          <PriceTierTable basePrice={product.price} tiers={tiers} quantity={quantity} />
          {quantity > 1 && (
            <p className="text-sm text-ink">
              Tạm tính {quantity} x {formatPrice(appliedPrice)} = <span className="font-mono font-semibold text-heading">{formatPrice(totalPrice)}</span>
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <label className="flex items-center gap-2 text-sm text-ink">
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
            <AddToCartButton productId={product.id} quantity={quantity} disabled={outOfStock} buyNow={true} />
            <AddToCartButton productId={product.id} quantity={quantity} disabled={outOfStock} />
            <Button type="button" onClick={handleFavourite} aria-pressed={isFavourite} className={isFavourite ? "text-hot" : ""}>
              {isFavourite ? 'Bỏ yêu thích' : 'Yêu thích'}
            </Button>
          </div>

          <PurchaseInfo warrantyMonths={product.warrantyMonths} orderTotal={totalPrice} />

          {product.datasheetUrl && (
            <a href={product.datasheetUrl} target="_blank" rel="noreferrer" className="inline-block text-accent underline hover:text-accent-hover">
              Xem tài liệu kỹ thuật
            </a>
          )}
        </div>
      </div>

      <section className="mt-10">
        <h2 className="mb-3 flex items-center gap-3 font-display text-xl font-bold uppercase tracking-wide text-heading"><span className="h-6 w-1.5 bg-brand-gradient" aria-hidden="true" />Thông số kỹ thuật</h2>
        <table className="notch w-full max-w-2xl border-collapse border border-line bg-card text-sm">
          <tbody>
            <tr className="row-glow border-b border-line">
              <th className="w-1/3 p-2 text-left font-semibold text-heading">Mã sản phẩm (SKU)</th>
              <td className="p-2 font-mono">{product.sku}</td>
            </tr>
            {product.partNumber && (
              <tr className="row-glow border-b border-line">
                <th className="p-2 text-left font-semibold text-heading">Mã nhà sản xuất</th>
                <td className="p-2 font-mono">{product.partNumber}</td>
              </tr>
            )}
            {product.manufacturer && (
              <tr className="row-glow border-b border-line">
                <th className="p-2 text-left font-semibold text-heading">Hãng sản xuất</th>
                <td className="p-2 text-ink">{product.manufacturer}</td>
              </tr>
            )}
            {product.packageType && (
              <tr className="row-glow border-b border-line">
                <th className="p-2 text-left font-semibold text-heading">Quy cách đóng gói</th>
                <td className="p-2 font-mono">{product.packageType}</td>
              </tr>
            )}
            {product.warrantyMonths !== null && product.warrantyMonths > 0 && (
              <tr className="row-glow border-b border-line">
                <th className="p-2 text-left font-semibold text-heading">Bảo hành</th>
                <td className="p-2 text-ink">{product.warrantyMonths} tháng</td>
              </tr>
            )}
            {product.attributes.map((attribute) => (
              <tr key={attribute.name} className="row-glow border-b border-line">
                <th className="p-2 text-left font-semibold text-heading">{attribute.name}</th>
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
          <h2 className="mb-3 flex items-center gap-3 font-display text-xl font-bold uppercase tracking-wide text-heading"><span className="h-6 w-1.5 bg-brand-gradient" aria-hidden="true" />Mô tả</h2>
          <p className="max-w-3xl whitespace-pre-line text-muted">{product.description}</p>
        </section>
      )}

      <ReviewSection productId={product.id} />
      {product.category !== null && <RelatedProducts productId={product.id} categoryId={product.category.id} />}
    </div>
  )
}
