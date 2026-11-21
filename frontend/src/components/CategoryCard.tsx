import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks/useSpotlight'
import type { CategoryNode } from '../types/product'

const ICON_PATHS: string[] = [
  'M9 3v2M15 3v2M9 19v2M15 19v2M3 9h2M3 15h2M19 9h2M19 15h2M7 7h10v10H7z',
  'M3 7h18v10H3zM7 17v3M17 17v3M7 11h4',
  'M3 9h18v6H3zM7 9v6M11 9v6M15 9v6M19 9v6',
  'M4 4h16v16H4zM9 9h6v6H9z',
  'M5 3h14v18H5zM9 7h6M9 17h6',
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 8v4l3 2',
]

interface CategoryCardProps {
  category: CategoryNode
  index: number
}

export default function CategoryCard({ category, index }: CategoryCardProps) {
  const spotlight = useSpotlight()
  const iconPath = ICON_PATHS[index % ICON_PATHS.length]

  return (
    <Link
      to={'/products?categoryId=' + category.id}
      onMouseMove={spotlight.onMouseMove}
      className="gradient-card spotlight flex h-28 flex-col items-center justify-center gap-2 p-3 text-center"
    >
      <span className="spot-glow" aria-hidden="true" />
      <svg
        width="28"
        height="28"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        className="text-accent"
        aria-hidden="true"
      >
        <path d={iconPath} />
      </svg>
      <span className="font-display font-semibold uppercase tracking-wide text-heading">{category.name}</span>
    </Link>
  )
}
