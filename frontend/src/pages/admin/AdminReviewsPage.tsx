import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { deleteAdminReview, getAdminReviews } from '../../api/adminReviews'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Pagination from '../../components/admin/Pagination'
import { useToast } from '../../context/ToastContext'
import type { AdminReviewPage } from '../../types/adminReview'
import { formatDateTime } from '../../utils/formatDate'

const PAGE_SIZE = 20

export default function AdminReviewsPage() {
  const { showToast } = useToast()
  const [productId, setProductId] = useState<string>('')
  const [rating, setRating] = useState<string>('')
  const [applied, setApplied] = useState({ productId: '', rating: '' })
  const [page, setPage] = useState<number>(0)
  const [data, setData] = useState<AdminReviewPage | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [reload, setReload] = useState<number>(0)

  useEffect(() => {
    async function load() {
      setLoading(true)
      try {
        const result = await getAdminReviews(applied.productId, applied.rating, page, PAGE_SIZE)
        setData(result)
        setError('')
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Không tải được đánh giá')
      }
      setLoading(false)
    }
    load()
  }, [applied, page, reload])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setApplied({ productId: productId.trim(), rating: rating })
  }

  async function handleDelete(reviewId: number, productName: string) {
    if (!window.confirm('Xóa đánh giá của sản phẩm "' + productName + '"?')) {
      return
    }
    try {
      await deleteAdminReview(reviewId)
      showToast('success', 'Đã xóa đánh giá')
      setReload(reload + 1)
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : 'Không xóa được đánh giá')
    }
  }

  return (
    <div>
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Đánh giá sản phẩm</h1>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-2">
        <label htmlFor="rv-product" className="sr-only">
          Mã sản phẩm
        </label>
        <input
          id="rv-product"
          type="number"
          min={1}
          className="input-field max-w-xs font-mono"
          placeholder="Mã sản phẩm (id)"
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
        />
        <label htmlFor="rv-rating" className="sr-only">
          Số sao
        </label>
        <select id="rv-rating" className="input-field max-w-xs" value={rating} onChange={(e) => setRating(e.target.value)}>
          <option value="">Mọi số sao</option>
          <option value="5">5 sao</option>
          <option value="4">4 sao</option>
          <option value="3">3 sao</option>
          <option value="2">2 sao</option>
          <option value="1">1 sao</option>
        </select>
        <Button type="submit">Lọc</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && data !== null && data.items.length === 0 && <p className="text-muted">Không có đánh giá nào.</p>}

      {data !== null && data.items.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Sản phẩm</th>
                <th className="p-3">Người đánh giá</th>
                <th className="p-3">Sao</th>
                <th className="p-3">Nội dung</th>
                <th className="p-3">Ngày</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {data.items.map((item) => (
                <tr key={item.reviewId} className="row-glow border-b border-line align-top even:bg-soft/40">
                  <td className="p-3">
                    <Link to={'/admin/products/' + item.productId + '/edit'} className="notch-sm px-2 py-1 font-semibold text-brand hover:bg-glow/10">
                      {item.productName}
                    </Link>
                    <p className="font-mono text-xs text-muted">#{item.productId}</p>
                  </td>
                  <td className="p-3">
                    {item.userName}
                    <p className="text-xs text-muted">{item.userEmail}</p>
                  </td>
                  <td className="p-3 font-mono">{item.rating}/5</td>
                  <td className="max-w-xs whitespace-pre-line p-3">{item.comment}</td>
                  <td className="p-3 font-mono text-xs">{formatDateTime(item.createdAt)}</td>
                  <td className="p-3">
                    <button type="button" className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10" onClick={() => handleDelete(item.reviewId, item.productName)}>
                      Xóa
                    </button>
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
