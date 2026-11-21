import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks/useSpotlight'
import type { ProductSummary } from '../types/product'
import Price from './Price'
import StockBadge from './StockBadge'

export default function ProductCard({ product }: { product: ProductSummary }) {
  const spotlight = useSpotlight()

  return (
    <Link
      to={'/products/' + product.id}
      onMouseMove={spotlight.onMouseMove}
      className="gradient-card spotlight block overflow-hidden transition-transform duration-200 hover:-translate-y-0.5"
    >
      <span className="spot-glow" aria-hidden="true" />
      <div className="m-px aspect-square overflow-hidden bg-soft">
        {product.thumbnail ? (
          <img src={product.thumbnail} alt={product.name} className="zoom-img h-full w-full object-cover" />
        ) : (
          <div className="flex h-full items-center justify-center text-sm text-muted">Chưa có ảnh</div>
        )}
      </div>
      <div className="space-y-1 p-3">
        <p className="font-mono text-xs text-muted">{product.partNumber}</p>
        <h3 className="line-clamp-2 font-semibold text-ink">{product.name}</h3>
        <Price value={product.price} className="text-accent" />
        <div>
          <StockBadge status={product.stockStatus} />
        </div>
      </div>
    </Link>
  )
}
