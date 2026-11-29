import { useEffect, useState } from 'react'
import type { CategoryNode } from '../types/product'
import { getCategoryIcon } from '../utils/categoryIcons'

interface CategoryTreeProps {
  categories: CategoryNode[]
  selectedId: number | null
  onSelect: (id: number | null) => void
}

const ACTIVE_ROW = 'border-accent bg-soft font-semibold text-accent'
const NORMAL_ROW = 'border-transparent text-ink hover:bg-soft hover:text-accent'

function containsId(node: CategoryNode, id: number): boolean {
  if (node.id === id) {
    return true
  }
  for (const child of node.children) {
    if (containsId(child, id)) {
      return true
    }
  }
  return false
}

function countAll(node: CategoryNode): number {
  let total = node.children.length
  for (const child of node.children) {
    total = total + countAll(child)
  }
  return total
}

function CategoryIcon({ index }: { index: number }) {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0" aria-hidden="true">
      <path d={getCategoryIcon(index)} />
    </svg>
  )
}

function ChevronIcon({ open }: { open: boolean }) {
  let rotateClass = 'transition-transform duration-200'
  if (open) {
    rotateClass = rotateClass + ' rotate-90'
  }
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" className={rotateClass} aria-hidden="true">
      <path d="M9 6l6 6-6 6" />
    </svg>
  )
}

interface ChildListProps {
  nodes: CategoryNode[]
  selectedId: number | null
  onSelect: (id: number | null) => void
}

function ChildList({ nodes, selectedId, onSelect }: ChildListProps) {
  return (
    <ul className="ml-4 mt-1 space-y-1 border-l border-line pl-3">
      {nodes.map((node) => {
        const active = node.id === selectedId
        return (
          <li key={node.id}>
            <button
              type="button"
              onClick={() => onSelect(node.id)}
              className={'block w-full border-l-2 px-2 py-1.5 text-left text-sm ' + (active ? ACTIVE_ROW : NORMAL_ROW)}
              aria-current={active ? 'true' : undefined}
            >
              {node.name}
            </button>
            {node.children.length > 0 && <ChildList nodes={node.children} selectedId={selectedId} onSelect={onSelect} />}
          </li>
        )
      })}
    </ul>
  )
}

export default function CategoryTree({ categories, selectedId, onSelect }: CategoryTreeProps) {
  const [openIds, setOpenIds] = useState<number[]>([])

  useEffect(() => {
    if (selectedId === null) {
      return
    }
    setOpenIds((previous) => {
      const next = [...previous]
      for (const node of categories) {
        if (containsId(node, selectedId) && !next.includes(node.id)) {
          next.push(node.id)
        }
      }
      return next
    })
  }, [selectedId, categories])

  function toggle(id: number) {
    if (openIds.includes(id)) {
      setOpenIds(openIds.filter((openId) => openId !== id))
    } else {
      setOpenIds([...openIds, id])
    }
  }

  const allActive = selectedId === null

  return (
    <nav aria-label="Danh mục sản phẩm">
      <h2 className="flex items-center gap-2 border-b border-line pb-3 font-display text-sm font-bold uppercase tracking-widest text-heading">
        <span className="h-4 w-1 bg-brand-gradient" aria-hidden="true" />
        Danh mục sản phẩm
      </h2>
      <ul className="mt-3 space-y-1">
        <li>
          <button
            type="button"
            onClick={() => onSelect(null)}
            className={'flex w-full items-center gap-3 border-l-2 px-3 py-2 text-left text-sm ' + (allActive ? ACTIVE_ROW : NORMAL_ROW)}
            aria-current={allActive ? 'true' : undefined}
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" className="shrink-0" aria-hidden="true">
              <path d="M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM13 13h7v7h-7z" />
            </svg>
            Tất cả sản phẩm
          </button>
        </li>
        {categories.map((node, index) => {
          const active = node.id === selectedId
          const hasChildren = node.children.length > 0
          const open = openIds.includes(node.id)
          const listId = 'category-children-' + node.id
          return (
            <li key={node.id}>
              <div className={'flex items-center border-l-2 ' + (active ? ACTIVE_ROW : NORMAL_ROW)}>
                <button
                  type="button"
                  onClick={() => onSelect(node.id)}
                  className="flex flex-1 items-center gap-3 px-3 py-2 text-left text-sm"
                  aria-current={active ? 'true' : undefined}
                >
                  <CategoryIcon index={index} />
                  <span className="flex-1">{node.name}</span>
                  {hasChildren && <span className="font-mono text-xs text-muted">{countAll(node)}</span>}
                </button>
                {hasChildren && (
                  <button
                    type="button"
                    onClick={() => toggle(node.id)}
                    className="px-3 py-2 text-muted hover:text-accent"
                    aria-expanded={open}
                    aria-controls={listId}
                    aria-label={(open ? 'Thu gọn ' : 'Mở rộng ') + node.name}
                  >
                    <ChevronIcon open={open} />
                  </button>
                )}
              </div>
              {hasChildren && open && (
                <div id={listId}>
                  <ChildList nodes={node.children} selectedId={selectedId} onSelect={onSelect} />
                </div>
              )}
            </li>
          )
        })}
      </ul>
    </nav>
  )
}
