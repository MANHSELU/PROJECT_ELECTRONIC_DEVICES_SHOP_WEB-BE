import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCustomerProfiles } from '../../api/customers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import Pagination from '../../components/admin/Pagination'
import type { CustomerProfileSummary, CustomerSort } from '../../types/customer'
import { getErrorText } from '../../utils/errors'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'

const PAGE_SIZE = 12

export default function AdminCustomersPage() {
  const navigate = useNavigate()
  const [customers, setCustomers] = useState<CustomerProfileSummary[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [totalElements, setTotalElements] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [sort, setSort] = useState<CustomerSort>('recent')
  const [filterVersion, setFilterVersion] = useState<number>(0)

  useEffect(() => {
    async function loadCustomers() {
      setLoading(true)
      try {
        const data = await getCustomerProfiles(keyword, sort, page, PAGE_SIZE)
        setCustomers(data.items)
        setTotalPages(data.totalPages)
        setTotalElements(data.totalElements)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadCustomers()
  }, [page, filterVersion])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function handleSortChange(value: string) {
    if (value === 'spent') {
      setSort('spent')
    } else {
      setSort('recent')
    }
    setPage(0)
    setFilterVersion(filterVersion + 1)
  }

  function openProfile(key: string) {
    navigate('/admin/customers/' + encodeURIComponent(key))
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Khách hàng</h1>
        {!loading && <p className="text-sm text-muted">{totalElements} khách hàng</p>}
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap items-end gap-3">
        <div className="min-w-[16rem] flex-1">
          <label htmlFor="customer-keyword" className="mb-1 block text-sm font-semibold text-ink">
            Tìm khách hàng
          </label>
          <input
            id="customer-keyword"
            type="search"
            className="input-field"
            placeholder="Tên, số điện thoại hoặc email..."
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="customer-sort" className="mb-1 block text-sm font-semibold text-ink">
            Sắp xếp
          </label>
          <select id="customer-sort" className="input-field" value={sort} onChange={(event) => handleSortChange(event.target.value)}>
            <option value="recent">Mua gần đây</option>
            <option value="spent">Chi tiêu nhiều nhất</option>
          </select>
        </div>
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && customers.length === 0 && error === '' && <p className="text-muted">Không có khách hàng nào phù hợp.</p>}

      {customers.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Khách hàng</th>
                <th className="p-3">Số điện thoại</th>
                <th className="p-3 text-right">Số đơn</th>
                <th className="p-3 text-right">Đã chi</th>
                <th className="p-3">Mua gần nhất</th>
                <th className="p-3 text-right">Báo giá đang mở</th>
              </tr>
            </thead>
            <tbody>
              {customers.map((customer) => (
                <tr
                  key={customer.key}
                  className="row-glow cursor-pointer border-t border-line even:bg-soft/40"
                  onClick={() => openProfile(customer.key)}
                >
                  <td className="p-3">
                    <Link
                      to={'/admin/customers/' + encodeURIComponent(customer.key)}
                      className="font-semibold text-heading hover:text-brand hover:underline"
                      onClick={(event) => event.stopPropagation()}
                    >
                      {customer.name === null || customer.name === '' ? 'Chưa có tên' : customer.name}
                    </Link>
                    {customer.hasAccount && (
                      <span className="notch-sm ml-2 inline-block border border-success px-1.5 text-xs text-success">Có tài khoản</span>
                    )}
                    {customer.email !== null && <p className="text-xs text-muted">{customer.email}</p>}
                  </td>
                  <td className="p-3 font-mono">{customer.phone === null ? '' : customer.phone}</td>
                  <td className="p-3 text-right font-mono">{customer.orderCount}</td>
                  <td className="p-3 text-right font-mono">{formatPrice(customer.totalSpent)}</td>
                  <td className="p-3 text-muted">{customer.lastOrderAt === null ? 'Chưa mua' : formatDateTime(customer.lastOrderAt)}</td>
                  <td className="p-3 text-right font-mono">{customer.openQuoteCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  )
}
