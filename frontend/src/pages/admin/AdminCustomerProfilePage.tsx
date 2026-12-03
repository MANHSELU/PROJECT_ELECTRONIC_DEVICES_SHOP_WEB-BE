import { useEffect, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getCustomerProfile } from '../../api/customers'
import { getQuoteStatusClass, getQuoteStatusLabel } from '../../api/quotes'
import Alert from '../../components/Alert'
import ButtonLink from '../../components/ButtonLink'
import CustomerNotesPanel from '../../components/admin/CustomerNotesPanel'
import StatusBadge from '../../components/admin/StatusBadge'
import { useAuth } from '../../context/AuthContext'
import type { CustomerNote, CustomerProfileDetail } from '../../types/customer'
import { getZaloLink } from '../../utils/customerLinks'
import { getErrorText } from '../../utils/errors'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { sourceLabel } from '../../utils/orderLabels'
import { canDoSales } from '../../utils/roles'

type ProfileTab = 'orders' | 'quotes' | 'notes'

const SECTION_CLASS = 'notch border border-line bg-card p-4'

function StatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="notch border border-line bg-card p-4">
      <p className="font-display text-xs font-semibold uppercase tracking-wide text-muted">{label}</p>
      <p className="mt-1 font-mono text-xl font-bold text-heading">{value}</p>
    </div>
  )
}

function dateOrDash(value: string | null): string {
  if (value === null) {
    return '-'
  }
  return formatDateTime(value)
}

export default function AdminCustomerProfilePage() {
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const params = useParams()
  const routeKey = params.key ? params.key : ''

  const [profile, setProfile] = useState<CustomerProfileDetail | null>(null)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [tab, setTab] = useState<ProfileTab>('orders')

  useEffect(() => {
    async function loadProfile() {
      setLoading(true)
      try {
        const data = await getCustomerProfile(routeKey)
        setProfile(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadProfile()
  }, [routeKey])

  function handleNotesChanged(notes: CustomerNote[]) {
    if (profile === null) {
      return
    }
    setProfile({ ...profile, notes: notes })
  }

  if (loading && profile === null) {
    return <p className="text-muted">Đang tải...</p>
  }
  if (profile === null) {
    return (
      <div>
        <Link to="/admin/customers" className="text-sm text-brand hover:underline">
          ← Danh sách khách hàng
        </Link>
        <div className="mt-3">
          <Alert type="error" text={error === '' ? 'Không tìm thấy khách hàng' : error} />
        </div>
      </div>
    )
  }

  const info = profile.info
  const stats = profile.stats
  const encodedKey = encodeURIComponent(info.key)
  let displayName = 'Chưa có tên'
  if (info.name !== null && info.name !== '') {
    displayName = info.name
  }

  const tabs: { value: ProfileTab; label: string }[] = [
    { value: 'orders', label: 'Đơn hàng (' + profile.orders.length + ')' },
    { value: 'quotes', label: 'Báo giá (' + profile.quotes.length + ')' },
    { value: 'notes', label: 'Ghi chú chăm sóc (' + profile.notes.length + ')' },
  ]

  return (
    <div>
      <Link to="/admin/customers" className="text-sm text-brand hover:underline">
        ← Danh sách khách hàng
      </Link>

      <div className="notch mb-4 mt-2 flex flex-wrap items-start justify-between gap-4 border border-line bg-card p-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">{displayName}</h1>
            {info.hasAccount && <span className="notch-sm border border-success px-2 py-0.5 text-xs font-semibold text-success">Có tài khoản</span>}
            {!info.hasAccount && <span className="notch-sm border border-line-strong px-2 py-0.5 text-xs font-semibold text-muted">Khách vãng lai</span>}
          </div>
          <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
            {info.phone !== null && (
              <a href={'tel:' + info.phone} className="font-mono text-brand hover:underline">
                {info.phone}
              </a>
            )}
            {info.phone !== null && (
              <a href={getZaloLink(info.phone)} target="_blank" rel="noreferrer" className="text-brand hover:underline">
                Nhắn Zalo
              </a>
            )}
            {info.email !== null && (
              <a href={'mailto:' + info.email} className="text-ink hover:underline">
                {info.email}
              </a>
            )}
          </div>
        </div>
        {canSell && (
          <div className="flex flex-wrap gap-2">
            <ButtonLink to={'/admin/quotes/new?customerKey=' + encodedKey}>Lập báo giá</ButtonLink>
            <ButtonLink to={'/admin/orders/new?customerKey=' + encodedKey} variant="primary">
              Lên đơn tại quầy
            </ButtonLink>
          </div>
        )}
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      <div className="mb-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Số đơn" value={String(stats.orderCount)} />
        <StatCard label="Đã chi" value={formatPrice(stats.totalSpent)} />
        <StatCard label="Trung bình / đơn" value={formatPrice(stats.averageOrderValue)} />
        <StatCard label="Đơn đầu tiên" value={dateOrDash(stats.firstOrderAt)} />
        <StatCard label="Đơn gần nhất" value={dateOrDash(stats.lastOrderAt)} />
        <StatCard label="Đơn đã hủy" value={String(stats.cancelledCount)} />
      </div>

      <div className="mb-3 flex flex-wrap gap-2" role="tablist" aria-label="Thông tin khách hàng">
        {tabs.map((item) => (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={tab === item.value}
            className={tab === item.value ? 'btn btn-primary' : 'btn btn-secondary'}
            onClick={() => setTab(item.value)}
          >
            {item.label}
          </button>
        ))}
      </div>

      {tab === 'orders' && (
        <section className={SECTION_CLASS}>
          {profile.orders.length === 0 && <p className="py-6 text-center text-muted">Khách chưa có đơn hàng nào.</p>}
          {profile.orders.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                    <th className="p-2">Mã đơn</th>
                    <th className="p-2">Ngày tạo</th>
                    <th className="p-2">Nguồn</th>
                    <th className="p-2">Trạng thái</th>
                    <th className="p-2 text-right">Tổng tiền</th>
                    <th className="p-2 text-right">Còn phải thu</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.orders.map((order) => (
                    <tr key={order.id} className="row-glow border-b border-line even:bg-soft/40">
                      <td className="p-2">
                        <Link to={'/admin/orders/' + order.id} className="font-mono font-semibold text-brand hover:underline">
                          {order.code === null ? '#' + order.id : order.code}
                        </Link>
                      </td>
                      <td className="p-2 text-muted">{dateOrDash(order.createdAt)}</td>
                      <td className="p-2">{sourceLabel(order.source)}</td>
                      <td className="p-2">
                        <StatusBadge value={order.status} />
                      </td>
                      <td className="p-2 text-right font-mono">{formatPrice(order.total)}</td>
                      <td className="p-2 text-right font-mono">{formatPrice(order.remaining)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'quotes' && (
        <section className={SECTION_CLASS}>
          {profile.quotes.length === 0 && <p className="py-6 text-center text-muted">Khách chưa có báo giá nào.</p>}
          {profile.quotes.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-line bg-soft font-display text-xs uppercase tracking-wide text-muted">
                    <th className="p-2">Mã báo giá</th>
                    <th className="p-2">Ngày tạo</th>
                    <th className="p-2">Trạng thái</th>
                    <th className="p-2 text-right">Tổng tiền</th>
                    <th className="p-2">Hạn báo giá</th>
                  </tr>
                </thead>
                <tbody>
                  {profile.quotes.map((quote) => (
                    <tr key={quote.id} className="row-glow border-b border-line even:bg-soft/40">
                      <td className="p-2">
                        <Link to={'/admin/quotes/' + quote.id} className="font-mono font-semibold text-brand hover:underline">
                          {quote.code}
                        </Link>
                      </td>
                      <td className="p-2 text-muted">{dateOrDash(quote.createdAt)}</td>
                      <td className="p-2">
                        <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getQuoteStatusClass(quote.status)}>
                          {getQuoteStatusLabel(quote.status)}
                        </span>
                      </td>
                      <td className="p-2 text-right font-mono">{formatPrice(quote.total)}</td>
                      <td className="p-2 text-muted">{dateOrDash(quote.validUntil)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {tab === 'notes' && (
        <section className={SECTION_CLASS}>
          <CustomerNotesPanel customerKey={info.key} notes={profile.notes} onChanged={handleNotesChanged} />
        </section>
      )}
    </div>
  )
}
