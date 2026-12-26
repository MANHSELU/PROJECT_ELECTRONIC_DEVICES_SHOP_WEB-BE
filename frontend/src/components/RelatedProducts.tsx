import { useEffect, useState } from 'react'
import { getProducts } from '../api/catalog'
import type { ProductSummary } from '../types/product'
import ProductCard from './ProductCard'
import SectionTitle from './SectionTitle'

const MAX_ITEMS = 4

interface RelatedProductsProps {
  productId: number
  categoryId: number
}

export default function RelatedProducts({ productId, categoryId }: RelatedProductsProps) {
  const [products, setProducts] = useState<ProductSummary[]>([])

  useEffect(() => {
    let cancelled = false
    async function load() {
      try {
        const data = await getProducts('categoryId=' + categoryId + '&sort=best_selling&size=' + (MAX_ITEMS + 1))
        const others: ProductSummary[] = []
        for (const item of data.content) {
          if (item.id !== productId && others.length < MAX_ITEMS) {
            others.push(item)
          }
        }
        if (!cancelled) {
          setProducts(others)
        }
      } catch (error) {
        if (!cancelled) {
          setProducts([])
        }
      }
    }
    load()
    return () => {
      cancelled = true
    }
  }, [productId, categoryId])

  if (products.length === 0) {
    return null
  }

  return (
    <section className="mt-12">
      <SectionTitle title="Sản phẩm tương tự" />
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>
    </section>
  )
}
