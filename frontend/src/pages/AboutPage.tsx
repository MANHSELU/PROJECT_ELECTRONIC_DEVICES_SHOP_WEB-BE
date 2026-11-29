import ButtonLink from '../components/ButtonLink'
import FeatureGrid from '../components/FeatureGrid'
import Reveal from '../components/Reveal'
import SectionTitle from '../components/SectionTitle'
import {
  SHOP_ADDRESS,
  SHOP_EMAIL,
  SHOP_HOTLINE,
  SHOP_HOTLINE_LINK,
  SHOP_HOURS,
  SHOP_NAME_FIRST,
  SHOP_NAME_SECOND,
} from '../config/shopInfo'

interface Milestone {
  year: string
  text: string
}

const MILESTONES: Milestone[] = [
  { year: '2024', text: 'Bắt đầu từ một góc nhỏ lắp ráp máy cho bạn bè và game thủ trong khu phố.' },
  { year: '2025', text: 'Mở cửa hàng đầu tiên, hợp tác với các nhà phân phối linh kiện chính hãng.' },
  { year: '2026', text: 'Ra mắt cửa hàng trực tuyến, giao hàng toàn quốc và hỗ trợ kỹ thuật qua tin nhắn.' },
]

interface ContactItem {
  label: string
  value: string
  link: string
}

const CONTACTS: ContactItem[] = [
  { label: 'Địa chỉ', value: SHOP_ADDRESS, link: '' },
  { label: 'Hotline', value: SHOP_HOTLINE, link: SHOP_HOTLINE_LINK },
  { label: 'Email', value: SHOP_EMAIL, link: 'mailto:' + SHOP_EMAIL },
  { label: 'Giờ mở cửa', value: SHOP_HOURS, link: '' },
]

export default function AboutPage() {
  return (
    <div>
      <section className="relative overflow-hidden border-b border-line">
        <div className="hero-grid-wrap" aria-hidden="true">
          <div className="hero-grid" />
        </div>
        <div className="relative mx-auto max-w-6xl px-4 py-16 md:py-20">
          <p className="inline-block border border-accent px-3 py-1 font-display text-xs font-semibold uppercase tracking-widest text-accent">
            Về chúng tôi
          </p>
          <h1 className="mt-5 font-display text-4xl font-bold uppercase tracking-wide md:text-5xl">
            <span className="text-gradient">{SHOP_NAME_FIRST}</span>
            <span className="text-heading">{SHOP_NAME_SECOND}</span>
          </h1>
          <p className="mt-4 max-w-2xl text-lg text-muted">
            Nơi những người mê phần cứng tìm được linh kiện chính hãng, thông số rõ ràng và người tư vấn hiểu chuyện.
          </p>
        </div>
      </section>

      <div className="mx-auto max-w-6xl space-y-14 px-4 py-12">
        <section className="grid gap-8 md:grid-cols-2">
          <Reveal>
            <SectionTitle title="Câu chuyện" />
            <p className="leading-relaxed text-ink">
              Chúng tôi tin rằng một bộ máy tốt bắt đầu từ việc chọn đúng linh kiện. Vì vậy mỗi sản phẩm trên NeonRig đều có thông số
              kỹ thuật đầy đủ, mã nhà sản xuất và tài liệu đi kèm để bạn so sánh dễ dàng.
            </p>
            <p className="mt-4 leading-relaxed text-ink">
              Đội ngũ kỹ thuật luôn sẵn sàng giúp bạn kiểm tra tương thích giữa CPU, mainboard, RAM và nguồn trước khi đặt hàng.
            </p>
          </Reveal>
          <Reveal delay={100}>
            <SectionTitle title="Hành trình" />
            <ol className="space-y-4 border-l border-line pl-5">
              {MILESTONES.map((item) => (
                <li key={item.year} className="relative">
                  <span className="absolute -left-[27px] top-1.5 h-3 w-3 rounded-full bg-accent shadow-[0_0_10px_rgb(34_211_238/0.8)]" aria-hidden="true" />
                  <p className="font-mono text-sm font-bold text-accent">{item.year}</p>
                  <p className="text-ink">{item.text}</p>
                </li>
              ))}
            </ol>
          </Reveal>
        </section>

        <section>
          <SectionTitle title="Cam kết của chúng tôi" />
          <FeatureGrid />
        </section>

        <section className="notch gradient-card p-6 md:p-8">
          <SectionTitle title="Liên hệ" />
          <dl className="grid gap-4 sm:grid-cols-2">
            {CONTACTS.map((item) => (
              <div key={item.label}>
                <dt className="text-xs uppercase tracking-widest text-muted">{item.label}</dt>
                <dd className="mt-1 text-ink">
                  {item.link === '' ? (
                    item.value
                  ) : (
                    <a href={item.link} className="text-accent hover:underline">
                      {item.value}
                    </a>
                  )}
                </dd>
              </div>
            ))}
          </dl>
          <div className="mt-6 flex flex-wrap gap-3">
            <ButtonLink to="/products" variant="primary" className="px-6 py-3">
              Xem sản phẩm
            </ButtonLink>
            <ButtonLink to="/messages" variant="secondary" className="px-6 py-3">
              Nhắn tin với shop
            </ButtonLink>
          </div>
        </section>
      </div>
    </div>
  )
}
