import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getCategories, getTopProducts } from '../api/catalog'
import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import Skeleton from '../components/Skeleton'
import type { CategoryNode, ProductSummary } from '../types/product'
import { getErrorText } from '../utils/errors'

export default function HomePage() {
  const [categories, setCategories] = useState<CategoryNode[]>([])
  const [products, setProducts] = useState<ProductSummary[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Tải danh mục và sản phẩm bán chạy khi mở trang
  useEffect(() => {
    async function load() {
      try {
        const categoryData = await getCategories()
        setCategories(categoryData)
        const topData = await getTopProducts()
        setProducts(topData)
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    load()
  }, [])

  return (
    <div>
      <Hero />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        {error !== '' && (
          <p role="alert" className="rounded border border-danger bg-card p-3 text-sm text-danger">
            <strong>Lỗi: </strong>
            {error}
          </p>
        )}

        <section>
          <h2 className="mb-4 text-xl font-bold text-heading">Danh mục sản phẩm</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            {loading && (
              <>
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
                <Skeleton className="h-24" />
              </>
            )}
            {categories.map((category) => (
              <Link
                key={category.id}
                to={'/products?categoryId=' + category.id}
                className="product-card flex h-24 items-center justify-center p-3 text-center font-semibold text-heading"
              >
                {category.name}
              </Link>
            ))}
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold text-heading">Sản phẩm bán chạy</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {loading && (
              <>
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
                <Skeleton className="h-64" />
              </>
            )}
            {products.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
          {!loading && products.length === 0 && error === '' && (
            <p className="text-sm text-muted">Chưa có sản phẩm nào.</p>
          )}
        </section>
      </div>
    </div>
  )
}
