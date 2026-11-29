import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks/useSpotlight'
import type { NewsArticle } from '../config/news'
import { formatNewsDate } from '../config/news'

const TAG_ICONS: Record<string, string> = {
  'Hướng dẫn': 'M4 5h13v14H6a2 2 0 0 1-2-2zM8 9h6M8 13h6',
  'Khuyến mãi': 'M20 12l-8 8-8-8V4h8zM8 8h.01',
  'Công nghệ': 'M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2M7 7h10v10H7z',
  'Cửa hàng': 'M4 9l2-5h12l2 5M4 9h16v11H4zM9 20v-6h6v6',
}

function tagIcon(tag: string): string {
  const path = TAG_ICONS[tag]
  if (path === undefined) {
    return 'M4 5h16v14H4z'
  }
  return path
}

export default function NewsCard({ article }: { article: NewsArticle }) {
  const spotlight = useSpotlight()

  return (
    <Link
      to={'/tin-tuc/' + article.slug}
      onMouseMove={spotlight.onMouseMove}
      className="gradient-card spotlight flex h-full flex-col overflow-hidden"
    >
      <span className="spot-glow" aria-hidden="true" />
      <div className="relative flex h-36 items-center justify-center overflow-hidden bg-soft">
        <div className="absolute inset-0 bg-brand-gradient opacity-20" aria-hidden="true" />
        <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.4" className="relative text-accent" aria-hidden="true">
          <path d={tagIcon(article.tag)} />
        </svg>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <div className="flex items-center justify-between gap-2 text-xs">
          <span className="font-display font-semibold uppercase tracking-widest text-accent">{article.tag}</span>
          <span className="font-mono text-muted">{formatNewsDate(article.date)}</span>
        </div>
        <h3 className="mt-2 font-display text-base font-semibold leading-snug text-heading">{article.title}</h3>
        <p className="mt-2 flex-1 text-sm text-muted">{article.excerpt}</p>
        <span className="mt-3 text-sm font-semibold text-accent">Đọc tiếp →</span>
      </div>
    </Link>
  )
}
