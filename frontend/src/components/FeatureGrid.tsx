import Reveal from './Reveal'

interface Feature {
  title: string
  text: string
  iconPath: string
}

const FEATURES: Feature[] = [
  {
    title: 'Chính hãng',
    text: 'Linh kiện nhập từ nhà phân phối, có đầy đủ nguồn gốc.',
    iconPath: 'M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4',
  },
  {
    title: 'Bảo hành',
    text: 'Bảo hành rõ ràng, đổi trả khi sản phẩm lỗi do nhà sản xuất.',
    iconPath: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v5l3 2',
  },
  {
    title: 'Giao nhanh',
    text: 'Đóng gói chống sốc, giao hàng nhanh trên toàn quốc.',
    iconPath: 'M3 7h11v9H3zM14 10h4l3 3v3h-7zM7 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM17 19a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3z',
  },
  {
    title: 'Hỗ trợ kỹ thuật',
    text: 'Tư vấn chọn linh kiện tương thích, hỗ trợ lắp đặt.',
    iconPath: 'M4 13v-1a8 8 0 0 1 16 0v1M4 13h3v5H4zM17 13h3v5h-3zM20 18c0 2-2 3-5 3',
  },
]

export default function FeatureGrid() {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
      {FEATURES.map((feature, index) => (
        <Reveal key={feature.title} delay={index * 100}>
          <div className="notch h-full border border-line bg-card p-5">
            <svg
              width="32"
              height="32"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              className="text-accent"
              aria-hidden="true"
            >
              <path d={feature.iconPath} />
            </svg>
            <h3 className="mt-3 font-display text-lg font-semibold uppercase tracking-wide text-heading">
              {feature.title}
            </h3>
            <p className="mt-1 text-sm text-muted">{feature.text}</p>
          </div>
        </Reveal>
      ))}
    </div>
  )
}
