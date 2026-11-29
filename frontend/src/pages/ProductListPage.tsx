import { useEffect, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getCategories, getCategoryFilters, getProducts } from '../api/catalog'
import CategoryTree from '../components/CategoryTree'
import FilterPanel from '../components/FilterPanel'
import Pagination from '../components/Pagination'
import ProductCard from '../components/ProductCard'
import Reveal from '../components/Reveal'
import Skeleton from '../components/Skeleton'
import type { CategoryFilters, CategoryNode, ProductPage } from '../types/product'
import { getErrorText } from '../utils/errors'

const PAGE_SIZE = 12

function readAttributes(params: URLSearchParams): Record<string, string[]> {
  const result: Record<string, string[]> = {}
  params.forEach((value, key) => {
    if (key.startsWith('attr.')) {
      const name = key.substring(5)
      if (result[name] === undefined) {
        result[name] = []
      }
      result[name].push(value)
    }
  })
  return result
}

export default function ProductListPage() {
  const [showFilters, setShowFilters] = useState<boolean>(false)
  const [searchParams, setSearchParams] = useSearchParams()
  const [categories, setCategories] = useState<CategoryNode[]>([])
  const [filters, setFilters] = useState<CategoryFilters | null>(null)
  const [result, setResult] = useState<ProductPage | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  const keyword = searchParams.get('keyword') ?? ''
  const categoryText = searchParams.get('categoryId')
  const categoryId = categoryText === null ? null : Number(categoryText)
  const manufacturers = searchParams.getAll('manufacturer')
  const attributes = readAttributes(searchParams)
  const minPrice = searchParams.get('minPrice') ?? ''
  const maxPrice = searchParams.get('maxPrice') ?? ''
  const inStock = searchParams.get('inStock') === 'true'
  const sort = searchParams.get('sort') ?? 'newest'
  const page = Number(searchParams.get('page') ?? '0')
  const queryString = searchParams.toString()

  useEffect(() => {
    getCategories()
      .then((data) => setCategories(data))
      .catch((err) => setError(getErrorText(err)))
  }, [])

  useEffect(() => {
    setFilters(null)
    if (categoryId === null) {
      return
    }
    getCategoryFilters(categoryId)
      .then((data) => setFilters(data))
      .catch(() => setFilters(null))
  }, [categoryText])

  useEffect(() => {
    setLoading(true)
    setError('')
    const params = new URLSearchParams(queryString)
    params.set('size', String(PAGE_SIZE))
    getProducts(params.toString())
      .then((data) => {
        setResult(data)
        setLoading(false)
      })
      .catch((err) => {
        setError(getErrorText(err))
        setLoading(false)
      })
  }, [queryString])

  function copyParams(): URLSearchParams {
    const copy = new URLSearchParams(searchParams)
    copy.set('page', '0')
    return copy
  }

  function handleSelectCategory(id: number | null) {
    const copy = new URLSearchParams()
    if (keyword !== '') {
      copy.set('keyword', keyword)
    }
    if (id !== null) {
      copy.set('categoryId', String(id))
    }
    setSearchParams(copy)
  }

  function toggleValue(key: string, value: string) {
    const copy = copyParams()
    const oldValues = copy.getAll(key)
    copy.delete(key)
    let found = false
    for (const item of oldValues) {
      if (item === value) {
        found = true
      } else {
        copy.append(key, item)
      }
    }
    if (!found) {
      copy.append(key, value)
    }
    setSearchParams(copy)
  }

  function handleApplyPrice(min: string, max: string) {
    const copy = copyParams()
    copy.delete('minPrice')
    copy.delete('maxPrice')
    if (min !== '') {
      copy.set('minPrice', min)
    }
    if (max !== '') {
      copy.set('maxPrice', max)
    }
    setSearchParams(copy)
  }

  function handleToggleInStock(checked: boolean) {
    const copy = copyParams()
    copy.delete('inStock')
    if (checked) {
      copy.set('inStock', 'true')
    }
    setSearchParams(copy)
  }

  function handleSort(value: string) {
    const copy = copyParams()
    copy.set('sort', value)
    setSearchParams(copy)
  }

  function handlePage(newPage: number) {
    const copy = new URLSearchParams(searchParams)
    copy.set('page', String(newPage))
    setSearchParams(copy)
    window.scrollTo(0, 0)
  }

  function handleClear() {
    const copy = new URLSearchParams()
    if (keyword !== '') {
      copy.set('keyword', keyword)
    }
    if (categoryId !== null) {
      copy.set('categoryId', String(categoryId))
    }
    setSearchParams(copy)
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">
        {keyword !== '' ? 'Kết quả cho "' + keyword + '"' : 'Sản phẩm'}
      </h1>

      <div className="grid gap-6 md:grid-cols-[240px_1fr]">
        <div className="self-start">
        <button
          type="button"
          onClick={() => setShowFilters(!showFilters)}
          className="notch-sm mb-2 w-full border border-line bg-card px-4 py-2 text-left font-display font-semibold uppercase tracking-wide text-heading hover:border-accent md:hidden"
        >
          {showFilters ? 'Ẩn bộ lọc' : 'Hiện bộ lọc và danh mục'}
        </button>
        <aside
          className={
            (showFilters ? 'block' : 'hidden') +
            ' space-y-4 md:block'
          }
        >
          <div className="notch border border-line bg-card/80 p-4 backdrop-blur">
            <CategoryTree categories={categories} selectedId={categoryId} onSelect={handleSelectCategory} />
          </div>
          <div className="notch border border-line bg-card/80 p-4 backdrop-blur">
            <FilterPanel
              filters={filters}
              manufacturers={manufacturers}
              attributes={attributes}
              minPrice={minPrice}
              maxPrice={maxPrice}
              inStock={inStock}
              onToggleManufacturer={(value) => toggleValue('manufacturer', value)}
              onToggleAttribute={(name, value) => toggleValue('attr.' + name, value)}
              onApplyPrice={handleApplyPrice}
              onToggleInStock={handleToggleInStock}
              onClear={handleClear}
            />
          </div>
        </aside>
        </div>

        <section>
          <div className="mb-4 flex items-center justify-between gap-4">
            <p className="font-mono text-sm text-muted" aria-live="polite">
              {result !== null && !loading ? result.totalElements + ' sản phẩm' : 'Đang tải...'}
            </p>
            <label className="flex items-center gap-2 text-sm text-muted">
              Sắp xếp
              <select value={sort} onChange={(event) => handleSort(event.target.value)} className="input-field w-auto">
                <option value="newest">Mới nhất</option>
                <option value="best_selling">Bán chạy</option>
                <option value="price_asc">Giá tăng dần</option>
                <option value="price_desc">Giá giảm dần</option>
                <option value="name_asc">Tên A-Z</option>
                <option value="name_desc">Tên Z-A</option>
              </select>
            </label>
          </div>

          {error !== '' && (
            <p role="alert" className="notch-sm mb-4 border border-danger bg-card p-3 text-sm text-danger">
              <strong>Lỗi: </strong>
              {error}
            </p>
          )}

          {loading && (
            <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
              <Skeleton className="h-64" />
            </div>
          )}

          {!loading && result !== null && (
            <>
              {result.content.length === 0 && (
                <p className="notch border border-line bg-card p-8 text-center text-muted">Không tìm thấy sản phẩm phù hợp.</p>
              )}
              <div className="grid grid-cols-2 gap-4 lg:grid-cols-3">
                {result.content.map((product, index) => (
                  <Reveal key={product.id} delay={(index % 3) * 70}>
                    <ProductCard product={product} />
                  </Reveal>
                ))}
              </div>
              <Pagination page={page} totalPages={result.totalPages} onChange={handlePage} />
            </>
          )}
        </section>
      </div>
    </div>
  )
}
