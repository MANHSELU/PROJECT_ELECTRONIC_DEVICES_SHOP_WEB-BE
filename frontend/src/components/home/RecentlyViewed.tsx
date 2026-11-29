import { useEffect, useState } from 'react'
import type { ProductSummary } from '../../types/product'
import { clearRecentlyViewed, getRecentlyViewed } from '../../utils/recentlyViewed'
import ProductCard from '../ProductCard'
import Reveal from '../Reveal'
import SectionTitle from '../SectionTitle'

export default function RecentlyViewed() {
  const [products, setProducts] = useState<ProductSummary[]>([])

  useEffect(() => {
    setProducts(getRecentlyViewed())
  }, [])

  function handleClear() {
    clearRecentlyViewed()
    setProducts([])
  }

  if (products.length === 0) {
    return null
  }

  return (
    <section>
      <SectionTitle title="Bạn đã xem gần đây" subtitle="Quay lại nhanh những linh kiện bạn đang cân nhắc" />
      <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
        {products.map((product, index) => (
          <Reveal key={product.id} delay={(index % 4) * 80}>
            <ProductCard product={product} />
          </Reveal>
        ))}
      </div>
      <div className="mt-6 text-center">
        <button type="button" onClick={handleClear} className="btn btn-secondary">
          Xóa lịch sử
        </button>
      </div>
    </section>
  )
}
