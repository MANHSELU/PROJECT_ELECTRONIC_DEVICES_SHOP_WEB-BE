import type { CategoryNode } from '../types/product'

interface CategoryTreeProps {
  categories: CategoryNode[]
  selectedId: number | null
  onSelect: (id: number | null) => void
}

function renderNode(node: CategoryNode, level: number, selectedId: number | null, onSelect: (id: number | null) => void) {
  let weightClass = ''
  if (node.id === selectedId) {
    weightClass = 'border-l-2 border-accent bg-soft font-bold text-accent'
  }
  return (
    <li key={node.id}>
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        className={'block w-full py-1 text-left text-sm text-ink hover:text-accent ' + weightClass}
        style={{ paddingLeft: level * 12 }}
        aria-current={node.id === selectedId ? 'true' : undefined}
      >
        {node.name}
      </button>
      {node.children && node.children.length > 0 && (
        <ul>{node.children.map((child) => renderNode(child, level + 1, selectedId, onSelect))}</ul>
      )}
    </li>
  )
}

export default function CategoryTree({ categories, selectedId, onSelect }: CategoryTreeProps) {
  return (
    <div>
      <h2 className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Danh mục</h2>
      <ul>
        <li>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={'block w-full py-1 text-left text-sm hover:text-accent ' + (selectedId === null ? 'border-l-2 border-accent bg-soft font-bold text-accent' : '')}
          >
            Tất cả
          </button>
        </li>
        {categories.map((node) => renderNode(node, 0, selectedId, onSelect))}
      </ul>
    </div>
  )
}
