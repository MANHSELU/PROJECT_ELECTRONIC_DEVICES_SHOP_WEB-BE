import { Link } from 'react-router-dom'
import type { ProductSummary } from '../types/product'
import Price from './Price'
import StockBadge from './StockBadge'

// Thẻ sản phẩm: hiệu ứng nâng khi rê chuột nằm trong class product-card
export default function ProductCard({ product }: { product: ProductSummary }) {
  return (
    <Link to={'/products/' + product.id} className="product-card block overflow-hidden">
      <div className="aspect-square overflow-hidden bg-slate-100">
        {product.thumbnail ? (
          <img src={product.thumbnail} alt={product.name} className="h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Chưa có ảnh</div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="font-mono text-xs text-muted">{product.partNumber}</p>
        <h3 className="line-clamp-2 font-semibold text-ink">{product.name}</h3>
        <Price value={product.price} className="text-navy" />
        <div>
          <StockBadge status={product.stockStatus} />
        </div>
      </div>
    </Link>
  )
}
