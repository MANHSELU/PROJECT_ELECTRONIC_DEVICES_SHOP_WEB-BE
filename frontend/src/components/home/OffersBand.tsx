import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { getActiveVouchers } from '../../api/home'
import { getPublicSettings } from '../../api/settings'
import type { PublicSettings } from '../../types/extras'
import type { ActiveVoucher } from '../../types/home'
import { formatPrice } from '../../utils/formatPrice'
import Reveal from '../Reveal'
import SectionTitle from '../SectionTitle'
import OfferTile from './OfferTile'
import VoucherTicket from './VoucherTicket'

const TRUCK_ICON = 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z'
const TICKET_ICON = 'M3 8a2 2 0 0 0 0 4v4h18v-4a2 2 0 0 1 0-4V4H3zM10 4v16'
const CHAT_ICON = 'M4 5h16v11H9l-5 4zM8 9h8M8 12h5'

function getShippingTitle(settings: PublicSettings | null): string {
  if (settings === null) {
    return 'Giao hàng toàn quốc'
  }
  if (settings.freeShipThreshold <= 0) {
    return 'Miễn phí ship mọi đơn'
  }
  return 'Miễn phí giao hàng'
}

function getShippingText(settings: PublicSettings | null): string {
  if (settings === null) {
    return 'Đóng gói chống sốc, giao nhanh đến tận nơi trên toàn quốc.'
  }
  if (settings.freeShipThreshold <= 0) {
    return 'Tất cả đơn hàng đều được giao miễn phí.'
  }
  return 'Cho đơn từ ' + formatPrice(settings.freeShipThreshold) + '. Đơn nhỏ hơn chỉ ' + formatPrice(settings.shippingFee) + ' phí ship.'
}

export default function OffersBand() {
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [voucher, setVoucher] = useState<ActiveVoucher | null>(null)

  useEffect(() => {
    getPublicSettings()
      .then((data) => setSettings(data))
      .catch(() => setSettings(null))
    getActiveVouchers()
      .then((list) => {
        if (Array.isArray(list) && list.length > 0) {
          setVoucher(list[0])
        }
      })
      .catch(() => setVoucher(null))
  }, [])

  return (
    <section>
      <SectionTitle title="Ưu đãi hôm nay" subtitle="Tiết kiệm hơn khi mua linh kiện tại NeonRig" />
      <div className="grid gap-4 md:grid-cols-3">
        <Reveal delay={0}>
          <OfferTile label="Vận chuyển" title={getShippingTitle(settings)} iconPath={TRUCK_ICON}>
            <p>{getShippingText(settings)}</p>
          </OfferTile>
        </Reveal>
        <Reveal delay={80}>
          <OfferTile label="Mã giảm giá" title="Voucher đang chạy" iconPath={TICKET_ICON}>
            {voucher !== null && <VoucherTicket voucher={voucher} />}
            {voucher === null && (
              <div className="flex flex-1 flex-col gap-3">
                <p>Hiện chưa có mã giảm giá. Theo dõi tin tức để không bỏ lỡ khuyến mãi sắp tới.</p>
                <Link to="/tin-tuc" className="mt-auto font-semibold text-accent hover:text-accent-hover">
                  Xem tin khuyến mãi →
                </Link>
              </div>
            )}
          </OfferTile>
        </Reveal>
        <Reveal delay={160}>
          <OfferTile label="Hỗ trợ" title="Tư vấn build PC miễn phí" iconPath={CHAT_ICON}>
            <div className="flex flex-1 flex-col gap-3">
              <p>Nhắn tin cho shop để được gợi ý cấu hình phù hợp ngân sách và kiểm tra tương thích linh kiện.</p>
              <Link to="/messages" className="mt-auto font-semibold text-accent hover:text-accent-hover">
                Nhắn tin tư vấn →
              </Link>
            </div>
          </OfferTile>
        </Reveal>
      </div>
    </section>
  )
}
