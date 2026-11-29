import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getProducts } from '../../api/catalog'
import type { CategoryNode, ProductSummary } from '../../types/product'
import ProductCard from '../ProductCard'
import Reveal from '../Reveal'
import Skeleton from '../Skeleton'

const ROW_SIZE = 4

function buildRowSkeletons() {
  const list = []
  for (let i = 0; i < ROW_SIZE; i++) {
    list.push(<Skeleton key={i} className="h-72" />)
  }
  return list
}

export default function CategoryProductRow({ category }: { category: CategoryNode }) {
  const [products, setProducts] = useState<ProductSummary[]>([])
  const [loading, setLoading] = useState<boolean>(true)

  useEffect(() => {
    setLoading(true)
    getProducts('categoryId=' + category.id + '&size=' + ROW_SIZE + '&sort=best_selling')
      .then((data) => setProducts(data.content))
      .catch(() => setProducts([]))
      .finally(() => setLoading(false))
  }, [category.id])

  if (!loading && products.length === 0) {
    return null
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-line pb-2">
        <h3 className="font-display text-lg font-semibold uppercase tracking-wide text-heading">{category.name}</h3>
        <Link
          to={'/products?categoryId=' + category.id}
          className="text-sm font-semibold text-accent hover:text-accent-hover"
          aria-label={'Xem thêm sản phẩm ' + category.name}
        >
          Xem thêm →
        </Link>
      </div>
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {loading && buildRowSkeletons()}
        {products.map((product, index) => (
          <Reveal key={product.id} delay={index * 80}>
            <ProductCard product={product} />
          </Reveal>
        ))}
      </div>
    </div>
  )
}
