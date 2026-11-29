import { Link } from 'react-router-dom'
import type { ShoppingNeed } from '../../config/needs'
import { useSpotlight } from '../../hooks/useSpotlight'

export default function NeedCard({ need }: { need: ShoppingNeed }) {
  const spotlight = useSpotlight()
  const link = '/products?keyword=' + encodeURIComponent(need.keyword)

  return (
    <Link
      to={link}
      onMouseMove={spotlight.onMouseMove}
      className="gradient-card spotlight flex h-full flex-col gap-3 p-6"
    >
      <span className="spot-glow" aria-hidden="true" />
      <span className="relative flex h-14 w-14 items-center justify-center overflow-hidden bg-soft text-accent">
        <span className="absolute inset-0 bg-brand-gradient opacity-20" aria-hidden="true" />
        <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" className="relative" aria-hidden="true">
          <path d={need.iconPath} />
        </svg>
      </span>
      <h3 className="font-display text-lg font-semibold uppercase tracking-wide text-heading">{need.title}</h3>
      <p className="flex-1 text-sm text-muted">{need.description}</p>
      <span className="text-sm font-semibold text-accent">Xem linh kiện phù hợp →</span>
    </Link>
  )
}
