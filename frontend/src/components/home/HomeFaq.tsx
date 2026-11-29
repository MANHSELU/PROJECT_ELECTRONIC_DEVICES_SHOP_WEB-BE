import { HOME_FAQ } from '../../config/faq'
import Reveal from '../Reveal'
import SectionTitle from '../SectionTitle'
import FaqEntry from './FaqEntry'

export default function HomeFaq() {
  return (
    <section>
      <SectionTitle title="Câu hỏi thường gặp" subtitle="Giải đáp nhanh trước khi bạn đặt hàng" />
      <Reveal>
        <div className="mx-auto max-w-3xl space-y-3">
          {HOME_FAQ.map((item) => (
            <FaqEntry key={item.question} item={item} />
          ))}
        </div>
      </Reveal>
    </section>
  )
}
