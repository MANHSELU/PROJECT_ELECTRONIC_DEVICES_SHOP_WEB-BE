export interface SettingsNavItem {
  id: string
  label: string
}

interface SettingsNavProps {
  items: SettingsNavItem[]
  activeId: string
  onSelect: (id: string) => void
}

export default function SettingsNav({ items, activeId, onSelect }: SettingsNavProps) {
  return (
    <nav aria-label="Nhóm cài đặt" className="flex gap-1 overflow-x-auto lg:sticky lg:top-20 lg:flex-col lg:self-start">
      {items.map((item) => {
        let itemClass = 'shrink-0 border-b-2 border-transparent px-3 py-2 text-left font-display font-semibold tracking-wide text-muted hover:text-accent lg:border-b-0 lg:border-l-2'
        if (item.id === activeId) {
          itemClass = 'shrink-0 border-b-2 border-accent bg-accent/10 px-3 py-2 text-left font-display font-semibold tracking-wide text-accent lg:border-b-0 lg:border-l-2'
        }
        return (
          <button key={item.id} type="button" className={itemClass} aria-current={item.id === activeId} onClick={() => onSelect(item.id)}>
            {item.label}
          </button>
        )
      })}
    </nav>
  )
}
