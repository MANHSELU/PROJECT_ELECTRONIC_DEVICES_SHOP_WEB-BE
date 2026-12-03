import { getSlotLabel } from '../../../utils/buildSlots'
import { MAX_CATEGORY_LEVEL } from '../../../utils/categoryTree'
import type { FlatCategory } from '../../../utils/categoryTree'

interface CategoryRowProps {
  category: FlatCategory
  expanded: boolean
  onToggle: (id: number) => void
  onAddChild: (category: FlatCategory) => void
  onEdit: (category: FlatCategory) => void
  onDelete: (category: FlatCategory) => void
}

const ACTION_CLASS = 'rounded px-2 py-1 text-sm font-semibold'

export default function CategoryRow({ category, expanded, onToggle, onAddChild, onEdit, onDelete }: CategoryRowProps) {
  let nameClass = 'text-ink'
  if (category.level === 1) {
    nameClass = 'font-display font-bold text-heading'
  }
  let arrowClass = 'transition-transform'
  if (expanded) {
    arrowClass = 'rotate-90 transition-transform'
  }

  return (
    <tr className="row-glow border-b border-line last:border-b-0">
      <td className="px-4 py-2">
        <div className="flex items-center gap-2" style={{ paddingLeft: (category.level - 1) * 24 }}>
          {category.childCount > 0 ? (
            <button
              type="button"
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded text-muted hover:bg-soft hover:text-accent"
              aria-expanded={expanded}
              aria-label={'Mở hoặc thu gọn ' + category.name}
              onClick={() => onToggle(category.id)}
            >
              <svg className={arrowClass} width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" aria-hidden="true">
                <path d="M9 6l6 6-6 6" />
              </svg>
            </button>
          ) : (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center" aria-hidden="true">
              <span className="h-1.5 w-1.5 rounded-full bg-line-strong" />
            </span>
          )}
          <span className={nameClass}>{category.name}</span>
        </div>
      </td>
      <td className="px-4 py-2 font-mono text-xs text-muted">{category.slug}</td>
      <td className="px-4 py-2 text-center font-mono text-sm text-muted">{category.childCount}</td>
      <td className="px-4 py-2">
        {category.buildSlot ? (
          <span className="inline-block whitespace-nowrap rounded-full border border-accent bg-accent/10 px-2.5 py-0.5 text-xs font-semibold text-accent">
            {getSlotLabel(category.buildSlot)}
          </span>
        ) : (
          <span className="text-sm text-muted">—</span>
        )}
      </td>
      <td className="whitespace-nowrap px-4 py-2 text-right">
        {category.level < MAX_CATEGORY_LEVEL && (
          <button type="button" className={ACTION_CLASS + ' text-accent hover:bg-glow/10'} onClick={() => onAddChild(category)}>
            Thêm con
          </button>
        )}
        <button type="button" className={ACTION_CLASS + ' text-accent hover:bg-glow/10'} onClick={() => onEdit(category)}>
          Sửa / chuyển
        </button>
        <button type="button" className={ACTION_CLASS + ' text-danger hover:bg-danger/10'} onClick={() => onDelete(category)}>
          Xóa
        </button>
      </td>
    </tr>
  )
}
