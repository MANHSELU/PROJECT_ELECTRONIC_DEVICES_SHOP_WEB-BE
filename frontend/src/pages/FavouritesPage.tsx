import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getFavourites } from '../api/social'
import Alert from '../components/Alert'
import ProductCard from '../components/ProductCard'
import Reveal from '../components/Reveal'
import Skeleton from '../components/Skeleton'
import type { ProductSummary } from '../types/product'
import { getErrorText, useRedirectOn401 } from '../utils/errors'

export default function FavouritesPage() {
  const redirectOn401 = useRedirectOn401()
  const [products, setProducts] = useState<ProductSummary[] | null>(null)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    getFavourites()
      .then((data) => setProducts(data))
      .catch((err) => {
        if (!redirectOn401(err)) {
          setError(getErrorText(err))
        }
      })
  }, [])

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Sản phẩm yêu thích</h1>
      {error !== '' && <Alert type="error" text={error} />}

      {products === null && error === '' && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
          <Skeleton className="h-64" />
        </div>
      )}

      {products !== null && products.length === 0 && (
        <p className="notch border border-line bg-card p-8 text-center text-muted">
          Chưa có sản phẩm yêu thích.{' '}
          <Link to="/products" className="text-accent underline">
            Xem sản phẩm
          </Link>
        </p>
      )}

      {products !== null && (
        <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
          {products.map((product, index) => (
            <Reveal key={product.id} delay={(index % 4) * 70}>
              <ProductCard product={product} />
            </Reveal>
          ))}
        </div>
      )}
    </div>
  )
}
