import type { FaqItem } from '../../config/faq'

export default function FaqEntry({ item }: { item: FaqItem }) {
  return (
    <details className="faq-item group notch-sm border border-line bg-card">
      <summary className="faq-summary flex cursor-pointer items-center justify-between gap-4 p-4 font-display font-semibold text-heading hover:text-accent">
        <span>{item.question}</span>
        <svg
          width="20"
          height="20"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          className="shrink-0 text-accent transition-transform duration-200 group-open:rotate-180"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </summary>
      <p className="border-t border-line px-4 pb-4 pt-3 text-sm text-muted">{item.answer}</p>
    </details>
  )
}
