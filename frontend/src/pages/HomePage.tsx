import { useEffect, useState } from 'react'
import { getCategories, getProducts } from '../api/catalog'
import BrandMarquee from '../components/BrandMarquee'
import ButtonLink from '../components/ButtonLink'
import CategoryCard from '../components/CategoryCard'
import FeatureGrid from '../components/FeatureGrid'
import Hero from '../components/Hero'
import NewsCard from '../components/NewsCard'
import CategoryProductRows from '../components/home/CategoryProductRows'
import CustomerReviews from '../components/home/CustomerReviews'
import HomeFaq from '../components/home/HomeFaq'
import OffersBand from '../components/home/OffersBand'
import RecentlyViewed from '../components/home/RecentlyViewed'
import ShopByNeed from '../components/home/ShopByNeed'
import ProductCard from '../components/ProductCard'
import Reveal from '../components/Reveal'
import SectionTitle from '../components/SectionTitle'
import Skeleton from '../components/Skeleton'
import StatsStrip from '../components/StatsStrip'
import type { StatItem } from '../components/StatsStrip'
import type { CategoryNode, ProductSummary } from '../types/product'
import { getErrorText } from '../utils/errors'
import { getLatestArticles } from '../config/news'

type TabName = 'newest' | 'best_selling'

const SKELETON_COUNT = 4

function buildSkeletons(height: string) {
  const list = []
  for (let i = 0; i < SKELETON_COUNT; i++) {
    list.push(<Skeleton key={i} className={height} />)
  }
  return list
}

function getCategoryColumns(count: number): string {
  if (count === 1) {
    return 'md:grid-cols-1'
  }
  if (count === 2) {
    return 'md:grid-cols-2'
  }
  if (count === 3 || count === 6 || count === 9) {
    return 'md:grid-cols-3'
  }
  if (count === 5 || count === 10) {
    return 'md:grid-cols-5'
  }
  return 'md:grid-cols-4'
}

function isLastOddItem(index: number, count: number): boolean {
  return count % 2 === 1 && index === count - 1
}

export default function HomePage() {
  const [categories, setCategories] = useState<CategoryNode[]>([])
  const [newest, setNewest] = useState<ProductSummary[]>([])
  const [bestSelling, setBestSelling] = useState<ProductSummary[]>([])
  const [totalProducts, setTotalProducts] = useState<number>(0)
  const [tab, setTab] = useState<TabName>('newest')
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function load() {
      try {
        const categoryData = await getCategories()
        setCategories(categoryData)
        const newestData = await getProducts('sort=newest&size=8')
        setNewest(newestData.content)
        setTotalProducts(newestData.totalElements)
        const bestData = await getProducts('sort=best_selling&size=8')
        setBestSelling(bestData.content)
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    load()
  }, [])

  let products = newest
  if (tab === 'best_selling') {
    products = bestSelling
  }

  const stats: StatItem[] = [
    { label: 'Sản phẩm', value: totalProducts },
    { label: 'Danh mục', value: categories.length },
    { label: 'Chính hãng', value: 100, suffix: '%' },
    { label: 'Mở cửa mỗi ngày', value: 13, suffix: ' giờ' },
  ]

  function getTabClass(name: TabName): string {
    const base = 'px-4 py-2 font-display text-sm font-semibold uppercase tracking-wide transition-colors '
    if (tab === name) {
      return base + 'border-b-2 border-accent text-accent'
    }
    return base + 'border-b-2 border-transparent text-muted hover:text-heading'
  }

  return (
    <div>
      <Hero />

      <section className="border-b border-line bg-card/60" aria-label="Thống kê">
        <StatsStrip items={stats} />
      </section>
      <BrandMarquee />

      <div className="mx-auto max-w-6xl space-y-16 px-4 py-12">
        {error !== '' && (
          <p role="alert" className="notch-sm border border-danger bg-card p-3 text-sm text-danger">
            <strong>Lỗi: </strong>
            {error}. Vui lòng tải lại trang sau ít phút.
          </p>
        )}

        <OffersBand />

        <section>
          <SectionTitle title="Danh mục nổi bật" subtitle="Chọn nhóm linh kiện bạn cần" />
          <div className={'grid grid-cols-2 gap-4 ' + getCategoryColumns(categories.length)}>
            {loading && buildSkeletons('h-28')}
            {categories.map((category, index) => (
              <Reveal key={category.id} delay={index * 60} className={isLastOddItem(index, categories.length) ? 'col-span-2 md:col-span-1' : ''}>
                <CategoryCard category={category} index={index} />
              </Reveal>
            ))}
          </div>
          {!loading && categories.length === 0 && error === '' && (
            <p className="text-sm text-muted">Chưa có danh mục nào.</p>
          )}
        </section>

        <ShopByNeed />

        <section>
          <SectionTitle title="Sản phẩm nổi bật" subtitle="Linh kiện mới về và được mua nhiều nhất" />
          <div className="mb-6 flex gap-2 border-b border-line" role="tablist" aria-label="Loại sản phẩm">
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'newest'}
              onClick={() => setTab('newest')}
              className={getTabClass('newest')}
            >
              Mới nhất
            </button>
            <button
              type="button"
              role="tab"
              aria-selected={tab === 'best_selling'}
              onClick={() => setTab('best_selling')}
              className={getTabClass('best_selling')}
            >
              Bán chạy
            </button>
          </div>
          <div className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
            {loading && buildSkeletons('h-72')}
            {products.map((product, index) => (
              <Reveal key={tab + product.id} delay={(index % 4) * 80}>
                <ProductCard product={product} />
              </Reveal>
            ))}
          </div>
          {!loading && products.length === 0 && error === '' && (
            <p className="text-sm text-muted">Chưa có sản phẩm nào. Bạn quay lại sau nhé.</p>
          )}
          <div className="mt-8 text-center">
            <ButtonLink to="/products" variant="secondary">
              Xem tất cả sản phẩm
            </ButtonLink>
          </div>
        </section>

        <CategoryProductRows categories={categories} />

        <CustomerReviews />

        <section>
          <SectionTitle title="Tin tức mới" subtitle="Hướng dẫn chọn linh kiện, khuyến mãi và tin công nghệ" />
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {getLatestArticles(3).map((article, index) => (
              <Reveal key={article.slug} delay={index * 80}>
                <NewsCard article={article} />
              </Reveal>
            ))}
          </div>
          <div className="mt-8 text-center">
            <ButtonLink to="/tin-tuc" variant="secondary">
              Xem tất cả tin tức
            </ButtonLink>
          </div>
        </section>

        <RecentlyViewed />

        <HomeFaq />

        <section>
          <SectionTitle title="Cam kết của chúng tôi" />
          <FeatureGrid />
        </section>

        <Reveal>
          <section className="gradient-card">
            <div className="flex flex-col items-center gap-4 p-8 text-center md:p-12">
              <h2 className="font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">
                Sẵn sàng nâng cấp bộ máy của bạn?
              </h2>
              <p className="max-w-xl text-muted">
                Chọn linh kiện theo thông số và đặt hàng chỉ trong vài bước. Chưa chắc có lắp vừa nhau không thì nhắn cho shop.
              </p>
              <ButtonLink to="/products" variant="primary" className="px-6 py-3">
                Mua sắm ngay
              </ButtonLink>
            </div>
          </section>
        </Reveal>
      </div>
    </div>
  )
}
