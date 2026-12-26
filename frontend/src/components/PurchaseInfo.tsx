import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getPublicSettings } from '../api/settings'
import type { PublicSettings } from '../types/extras'
import { formatPrice } from '../utils/formatPrice'

interface PurchaseInfoProps {
  warrantyMonths: number | null
  orderTotal: number
}

export default function PurchaseInfo({ warrantyMonths, orderTotal }: PurchaseInfoProps) {
  const [settings, setSettings] = useState<PublicSettings | null>(null)

  useEffect(() => {
    async function load() {
      try {
        setSettings(await getPublicSettings())
      } catch (error) {
        setSettings(null)
      }
    }
    load()
  }, [])

  let warrantyText = 'Theo chính sách của hãng'
  if (warrantyMonths !== null && warrantyMonths > 0) {
    warrantyText = warrantyMonths + ' tháng, tính từ ngày nhận hàng'
  }

  let shippingText = 'Giao hàng toàn quốc'
  if (settings !== null) {
    if (orderTotal >= settings.freeShipThreshold) {
      shippingText = 'Miễn phí giao hàng'
    } else {
      shippingText = 'Phí giao ' + formatPrice(settings.shippingFee) + ', miễn phí cho đơn từ ' + formatPrice(settings.freeShipThreshold)
    }
  }

  const rows = [
    { label: 'Bảo hành', text: warrantyText, link: '/chinh-sach/bao-hanh' },
    { label: 'Giao hàng', text: shippingText, link: '/chinh-sach/van-chuyen' },
    { label: 'Đổi trả', text: 'Đổi mới trong 7 ngày nếu lỗi do nhà sản xuất', link: '/chinh-sach/doi-tra' },
  ]

  return (
    <dl className="notch-sm divide-y divide-line border border-line bg-card text-sm">
      {rows.map((row) => (
        <div key={row.label} className="flex items-baseline gap-3 px-3 py-2">
          <dt className="w-20 shrink-0 font-semibold text-heading">{row.label}</dt>
          <dd className="flex-1 text-ink">{row.text}</dd>
          <Link to={row.link} className="shrink-0 text-accent hover:underline" aria-label={'Xem chính sách ' + row.label.toLowerCase()}>
            Chi tiết
          </Link>
        </div>
      ))}
    </dl>
  )
}
