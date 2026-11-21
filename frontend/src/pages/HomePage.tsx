import Hero from '../components/Hero'
import ProductCard from '../components/ProductCard'
import Skeleton from '../components/Skeleton'
import type { ProductSummary } from '../types/product'

// Dữ liệu mẫu để xem thẻ sản phẩm, sẽ thay bằng API sau
const sampleProducts: ProductSummary[] = [
  { id: 1, name: 'Kit phát triển ESP32 DevKit V1', partNumber: 'ESP32-DEVKIT-V1', price: 185000, imageUrl: null, stockStatus: 'IN_STOCK' },
  { id: 2, name: 'Điện trở 10k 1/4W 5% (gói 100 con)', partNumber: 'CFR-25JB-10K', price: 12000, imageUrl: null, stockStatus: 'LOW_STOCK' },
  { id: 3, name: 'Cảm biến nhiệt độ độ ẩm DHT22', partNumber: 'DHT22', price: 95000, imageUrl: null, stockStatus: 'OUT_OF_STOCK' },
]

export default function HomePage() {
  return (
    <div>
      <Hero />
      <div className="mx-auto max-w-6xl space-y-10 px-4 py-10">
        <section>
          <h2 className="mb-4 text-xl font-bold text-navy">Danh mục nổi bật</h2>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
            <Skeleton className="h-24" />
          </div>
        </section>

        <section>
          <h2 className="mb-4 text-xl font-bold text-navy">Sản phẩm bán chạy</h2>
          <p className="mb-4 text-sm text-muted">Dữ liệu mẫu, sẽ nối API sản phẩm sau.</p>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {sampleProducts.map((product) => (
              <ProductCard key={product.id} product={product} />
            ))}
          </div>
        </section>
      </div>
    </div>
  )
}
