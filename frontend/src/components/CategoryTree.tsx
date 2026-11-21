import type { CategoryNode } from '../types/product'

interface CategoryTreeProps {
  categories: CategoryNode[]
  selectedId: number | null
  onSelect: (id: number | null) => void
}

// Vẽ một danh mục và các danh mục con (thụt vào theo cấp)
function renderNode(node: CategoryNode, level: number, selectedId: number | null, onSelect: (id: number | null) => void) {
  let weightClass = ''
  if (node.id === selectedId) {
    weightClass = 'font-bold text-heading underline'
  }
  return (
    <li key={node.id}>
      <button
        type="button"
        onClick={() => onSelect(node.id)}
        className={'block w-full py-1 text-left text-sm hover:text-info ' + weightClass}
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

// Cây danh mục ở thanh bên trái
export default function CategoryTree({ categories, selectedId, onSelect }: CategoryTreeProps) {
  return (
    <div>
      <h2 className="mb-2 font-bold text-heading">Danh mục</h2>
      <ul>
        <li>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={'block w-full py-1 text-left text-sm hover:text-info ' + (selectedId === null ? 'font-bold text-heading underline' : '')}
          >
            Tất cả
          </button>
        </li>
        {categories.map((node) => renderNode(node, 0, selectedId, onSelect))}
      </ul>
    </div>
  )
}
