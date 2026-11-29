import { Link } from 'react-router-dom'
import { useSpotlight } from '../hooks/useSpotlight'
import type { CategoryNode } from '../types/product'
import { getCategoryIcon } from '../utils/categoryIcons'


interface CategoryCardProps {
  category: CategoryNode
  index: number
}

export default function CategoryCard({ category, index }: CategoryCardProps) {
  const spotlight = useSpotlight()
  const iconPath = getCategoryIcon(index)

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
