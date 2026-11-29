import { useEffect, useState } from 'react'
import type { CSSProperties, ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { getCategories } from '../api/catalog'
import { getPublicSettings } from '../api/settings'
import { useAuth } from '../context/AuthContext'
import { POLICIES } from '../config/policies'
import {
  SHOP_ADDRESS,
  SHOP_EMAIL,
  SHOP_HOTLINE,
  SHOP_HOTLINE_LINK,
  SHOP_HOURS,
  SHOP_NAME,
  SHOP_NAME_FIRST,
  SHOP_NAME_SECOND,
  SHOP_TAGLINE,
  SHOP_YEAR,
  SOCIAL_LINKS,
} from '../config/shopInfo'
import type { SocialLink } from '../config/shopInfo'
import type { CategoryNode } from '../types/product'
import { formatPrice } from '../utils/formatPrice'

const MAX_FOOTER_CATEGORIES = 6
const PAYMENT_METHODS: string[] = ['COD', 'VietQR', 'VNPay']

function FooterHeading({ text }: { text: string }) {
  return (
    <p className="mb-3 flex items-center gap-2 font-display text-sm font-semibold uppercase tracking-widest text-heading">
      <span className="h-3 w-1 bg-brand-gradient" aria-hidden="true" />
      {text}
    </p>
  )
}

function FooterLink({ to, text }: { to: string; text: string }) {
  return (
    <li>
      <Link to={to} className="footer-link">
        {text}
      </Link>
    </li>
  )
}

function SocialIcon({ link }: { link: SocialLink }) {
  const url = 'url(/social/' + link.file + '.svg)'
  const style = {
    maskImage: url,
    WebkitMaskImage: url,
    '--logo-dark': link.darkColor,
    '--logo-light': link.lightColor,
  } as CSSProperties
  return (
    <a href={link.url} target="_blank" rel="noopener noreferrer" className="social-button" aria-label={link.name}>
      <span className="brand-logo social-logo" style={style} aria-hidden="true" />
    </a>
  )
}

function ContactRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex gap-2">
      <span className="w-20 shrink-0 text-muted">{label}</span>
      <span className="text-ink">{children}</span>
    </li>
  )
}

export default function Footer() {
  const { user } = useAuth()
  const [categories, setCategories] = useState<CategoryNode[]>([])
  const [shippingFee, setShippingFee] = useState<number | null>(null)
  const [freeShipThreshold, setFreeShipThreshold] = useState<number | null>(null)

  useEffect(() => {
    async function loadCategories() {
      try {
        const data = await getCategories()
        setCategories(data.slice(0, MAX_FOOTER_CATEGORIES))
      } catch (error) {
        setCategories([])
      }
    }
    async function loadSettings() {
      try {
        const data = await getPublicSettings()
        setShippingFee(data.shippingFee)
        setFreeShipThreshold(data.freeShipThreshold)
      } catch (error) {
        setShippingFee(null)
      }
    }
    loadCategories()
    loadSettings()
  }, [])

  function scrollToTop() {
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <footer className="relative mt-16 border-t border-line bg-card text-sm text-muted">
      <div className="h-px bg-brand-gradient" aria-hidden="true" />

      <div className="mx-auto grid max-w-6xl gap-10 px-4 py-12 sm:grid-cols-2 lg:grid-cols-12">
        <div className="lg:col-span-4">
          <Link to="/" className="font-display text-2xl font-bold uppercase tracking-wider">
            <span className="text-gradient">{SHOP_NAME_FIRST}</span>
            <span className="text-heading">{SHOP_NAME_SECOND}</span>
          </Link>
          <p className="mt-3 leading-relaxed">{SHOP_TAGLINE}</p>
          <ul className="mt-5 space-y-2">
            <ContactRow label="Địa chỉ">{SHOP_ADDRESS}</ContactRow>
            <ContactRow label="Hotline">
              <a href={SHOP_HOTLINE_LINK} className="font-mono text-accent hover:underline">
                {SHOP_HOTLINE}
              </a>
            </ContactRow>
            <ContactRow label="Email">
              <a href={'mailto:' + SHOP_EMAIL} className="text-accent hover:underline">
                {SHOP_EMAIL}
              </a>
            </ContactRow>
            <ContactRow label="Giờ mở cửa">{SHOP_HOURS}</ContactRow>
          </ul>
          <div className="mt-5 flex items-center gap-4">
            {SOCIAL_LINKS.map((link) => (
              <SocialIcon key={link.file} link={link} />
            ))}
          </div>
        </div>

        <nav className="lg:col-span-2" aria-label="Danh mục sản phẩm">
          <FooterHeading text="Danh mục" />
          <ul className="space-y-2">
            {categories.map((category) => (
              <FooterLink key={category.id} to={'/products?categoryId=' + category.id} text={category.name} />
            ))}
            <FooterLink to="/products" text="Xem tất cả sản phẩm" />
          </ul>
        </nav>

        <nav className="lg:col-span-2" aria-label="Hỗ trợ khách hàng">
          <FooterHeading text="Hỗ trợ" />
          <ul className="space-y-2">
            <FooterLink to="/gioi-thieu" text="Giới thiệu NeonRig" />
            <FooterLink to="/tin-tuc" text="Tin tức" />
            {POLICIES.map((policy) => (
              <FooterLink key={policy.slug} to={'/chinh-sach/' + policy.slug} text={policy.title} />
            ))}
          </ul>
        </nav>

        <nav className="lg:col-span-2" aria-label="Tài khoản">
          <FooterHeading text="Tài khoản" />
          <ul className="space-y-2">
            {user === null && <FooterLink to="/common/login" text="Đăng nhập" />}
            {user === null && <FooterLink to="/register" text="Đăng ký" />}
            {user !== null && <FooterLink to="/profile" text="Thông tin tài khoản" />}
            <FooterLink to="/orders" text="Đơn hàng của tôi" />
            <FooterLink to="/cart" text="Giỏ hàng" />
            <FooterLink to="/favourites" text="Sản phẩm yêu thích" />
            <FooterLink to="/messages" text="Nhắn tin với shop" />
          </ul>
        </nav>

        <div className="lg:col-span-2">
          <FooterHeading text="Thanh toán" />
          <div className="flex flex-wrap gap-2">
            {PAYMENT_METHODS.map((method) => (
              <span key={method} className="notch-sm border border-line bg-soft px-3 py-1 font-display text-xs font-semibold uppercase tracking-wide text-heading">
                {method}
              </span>
            ))}
          </div>
          <div className="mt-6">
            <FooterHeading text="Vận chuyển" />
            {shippingFee !== null && freeShipThreshold !== null ? (
              <p className="leading-relaxed">
                Phí giao hàng <span className="font-mono text-ink">{formatPrice(shippingFee)}</span>. Miễn phí cho đơn từ{' '}
                <span className="font-mono text-accent">{formatPrice(freeShipThreshold)}</span>.
              </p>
            ) : (
              <p>Giao hàng toàn quốc.</p>
            )}
          </div>
        </div>
      </div>

      <div className="border-t border-line">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-4 py-5 text-xs sm:flex-row">
          <p>
            © {SHOP_YEAR} {SHOP_NAME}. Đồ án môn học.
          </p>
          <button type="button" onClick={scrollToTop} className="footer-link font-display uppercase tracking-widest">
            Lên đầu trang ↑
          </button>
        </div>
      </div>
    </footer>
  )
}
