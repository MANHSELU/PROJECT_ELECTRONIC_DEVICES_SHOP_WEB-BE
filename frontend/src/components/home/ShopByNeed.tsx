import { SHOPPING_NEEDS } from '../../config/needs'
import Reveal from '../Reveal'
import SectionTitle from '../SectionTitle'
import NeedCard from './NeedCard'

export default function ShopByNeed() {
  return (
    <section>
      <SectionTitle title="Mua theo nhu cầu" subtitle="Chọn mục đích sử dụng, chúng tôi gợi ý linh kiện phù hợp" />
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {SHOPPING_NEEDS.map((need, index) => (
          <Reveal key={need.title} delay={index * 80}>
            <NeedCard need={need} />
          </Reveal>
        ))}
      </div>
    </section>
  )
}
