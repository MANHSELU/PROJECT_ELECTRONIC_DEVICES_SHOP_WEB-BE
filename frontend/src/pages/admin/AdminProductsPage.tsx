import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { getAdminProducts, getCategoryTree, hideProduct, showProduct } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Price from '../../components/Price'
import ExcelImportButtons from '../../components/admin/ExcelImportButtons'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { AdminProductPage, CategoryNode } from '../../types/admin'

const PAGE_SIZE = 10

export function buildCategoryOptions(nodes: CategoryNode[], level: number, result: { id: number; label: string }[]) {
  for (let i = 0; i < nodes.length; i++) {
    result.push({ id: nodes[i].id, label: '— '.repeat(level) + nodes[i].name })
    buildCategoryOptions(nodes[i].children, level + 1, result)
  }
}

export default function AdminProductsPage() {
  const { showToast } = useToast()
  const { user } = useAuth()
  let canManage = false
  if (user !== null && user.role === 'ADMIN') {
    canManage = true
  }
  const [keyword, setKeyword] = useState<string>('')
  const [categoryId, setCategoryId] = useState<string>('')
  const [applied, setApplied] = useState({ keyword: '', categoryId: '' })
  const [page, setPage] = useState<number>(0)
  const [data, setData] = useState<AdminProductPage | null>(null)
  const [categories, setCategories] = useState<CategoryNode[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [reload, setReload] = useState<number>(0)

  useEffect(() => {
    async function loadCategories() {
      try {
        const tree = await getCategoryTree()
        setCategories(tree)
      } catch (err) {
        setCategories([])
      }
    }
    loadCategories()
  }, [])

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getAdminProducts(page, PAGE_SIZE, applied.keyword, applied.categoryId)
        setData(result)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được sản phẩm')
      }
      setLoading(false)
    }
    load()
  }, [applied, page, reload])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setApplied({ keyword: keyword.trim(), categoryId: categoryId })
  }

  async function handleHide(id: number, name: string) {
    if (!window.confirm('Ẩn sản phẩm "' + name + '"?')) {
      return
    }
    try {
      await hideProduct(id)
      showToast('success', 'Đã ẩn sản phẩm')
      setReload(reload + 1)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không ẩn được sản phẩm')
    }
  }

  async function handleShow(id: number) {
    try {
      await showProduct(id)
      showToast('success', 'Đã hiện lại sản phẩm')
      setReload(reload + 1)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không hiện lại được sản phẩm')
    }
  }

  const options: { id: number; label: string }[] = []
  buildCategoryOptions(categories, 0, options)

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Sản phẩm</h1>
        {canManage && (
          <div className="flex flex-wrap gap-2">
            <ExcelImportButtons
              templateUrl="/api/admin/products/import-template"
              importUrl="/api/admin/products/import"
              fileName="mau-nhap-san-pham.xlsx"
              onImported={() => setReload(reload + 1)}
            />
            <Link to="/admin/products/new" className="btn btn-primary">
              Thêm sản phẩm
            </Link>
          </div>
        )}
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-2">
        <label htmlFor="prod-keyword" className="sr-only">
          Tìm theo tên, SKU, mã linh kiện
        </label>
        <input
          id="prod-keyword"
          className="input-field max-w-xs"
          placeholder="Tên, SKU, mã linh kiện"
          value={keyword}
          onChange={(e) => setKeyword(e.target.value)}
        />
        <label htmlFor="prod-category" className="sr-only">
          Danh mục
        </label>
        <select id="prod-category" className="input-field max-w-xs" value={categoryId} onChange={(e) => setCategoryId(e.target.value)}>
          <option value="">Mọi danh mục</option>
          {options.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && data !== null && data.content.length === 0 && <p className="text-muted">Không có sản phẩm nào.</p>}

      {data !== null && data.content.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Ảnh</th>
                <th className="p-3">Sản phẩm</th>
                <th className="p-3">SKU</th>
                <th className="p-3 text-right">Giá</th>
                <th className="p-3 text-right">Tồn</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.content.map((item) => (
                <tr key={item.id} className="row-glow border-b border-line even:bg-soft/40">
                  <td className="p-3">
                    {item.thumbnail ? (
                      <img src={item.thumbnail} alt={item.name} className="h-10 w-10 border border-line object-cover" />
                    ) : (
                      <span className="text-xs text-muted">Không ảnh</span>
                    )}
                  </td>
                  <td className="p-3">
                    {item.name}
                    {item.category && <p className="text-xs text-muted">{item.category.name}</p>}
                  </td>
                  <td className="p-3 font-mono">{item.sku}</td>
                  <td className="p-3 text-right">
                    <Price value={item.price} />
                  </td>
                  <td className="p-3 text-right font-mono">{item.quantity}</td>
                  <td className="p-3">
                    <span
                      className={
                        'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' +
                        (item.isActive ? 'border-success text-success' : 'border-line-strong text-muted')
                      }
                    >
                      {item.isActive ? 'Đang bán' : 'Đã ẩn'}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className="flex gap-1">
                      <Link to={'/admin/products/' + item.id + '/edit'} className="notch-sm px-2 py-1 font-semibold text-brand hover:bg-glow/10">
                        Sửa
                      </Link>
                      {canManage && item.isActive && (
                        <button type="button" className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10" onClick={() => handleHide(item.id, item.name)}>
                          Ẩn
                        </button>
                      )}
                      {canManage && !item.isActive && (
                        <button type="button" className="notch-sm px-2 py-1 font-semibold text-brand hover:bg-glow/10" onClick={() => handleShow(item.id)}>
                          Hiện lại
                        </button>
                      )}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {data !== null && <Pagination page={page} totalPages={data.totalPages} onChange={setPage} />}
    </div>
  )
}
