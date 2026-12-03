import type { FlatCategory } from '../../../utils/categoryTree'
import CategoryRow from './CategoryRow'

interface CategoryTableProps {
  rows: FlatCategory[]
  collapsedIds: number[]
  searching: boolean
  onToggle: (id: number) => void
  onAddChild: (category: FlatCategory) => void
  onEdit: (category: FlatCategory) => void
  onDelete: (category: FlatCategory) => void
}

const HEAD_CLASS = 'px-4 py-3 font-display text-xs font-semibold uppercase tracking-wide text-muted'

export default function CategoryTable({ rows, collapsedIds, searching, onToggle, onAddChild, onEdit, onDelete }: CategoryTableProps) {
  return (
    <div className="overflow-x-auto rounded-lg border border-line bg-card">
      <table className="w-full min-w-[720px] border-collapse text-left">
        <thead className="border-b border-line bg-soft">
          <tr>
            <th className={HEAD_CLASS}>Tên danh mục</th>
            <th className={HEAD_CLASS}>Đường dẫn</th>
            <th className={HEAD_CLASS + ' text-center'}>Danh mục con</th>
            <th className={HEAD_CLASS}>Nhóm Build PC</th>
            <th className={HEAD_CLASS + ' text-right'}>Thao tác</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((item) => (
            <CategoryRow
              key={item.id}
              category={item}
              expanded={searching || !collapsedIds.includes(item.id)}
              onToggle={onToggle}
              onAddChild={onAddChild}
              onEdit={onEdit}
              onDelete={onDelete}
            />
          ))}
        </tbody>
      </table>
    </div>
  )
}
