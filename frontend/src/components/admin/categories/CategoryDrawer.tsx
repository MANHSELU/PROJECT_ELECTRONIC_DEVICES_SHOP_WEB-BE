import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createCategory, updateCategory } from '../../../api/admin'
import { BUILD_SLOT_OPTIONS } from '../../../utils/buildSlots'
import { getParentOptions, MAX_CATEGORY_LEVEL } from '../../../utils/categoryTree'
import type { FlatCategory } from '../../../utils/categoryTree'
import { getErrorText } from '../../../utils/errors'
import Alert from '../../Alert'
import Button from '../../Button'
import FormField from '../../FormField'

interface CategoryDrawerProps {
  categories: FlatCategory[]
  editing: FlatCategory | null
  startParentId: number | null
  onClose: () => void
  onSaved: (message: string, parentId: number | null) => void
}

const LABEL_CLASS = 'mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading'

export default function CategoryDrawer({ categories, editing, startParentId, onClose, onSaved }: CategoryDrawerProps) {
  let startName = ''
  let startParent = ''
  let startSlot = ''
  let title = 'Thêm danh mục'
  let editingId: number | null = null
  if (startParentId !== null) {
    startParent = String(startParentId)
  }
  if (editing !== null) {
    title = 'Sửa danh mục'
    editingId = editing.id
    startName = editing.name
    startSlot = editing.buildSlot || ''
    if (editing.parentId !== null) {
      startParent = String(editing.parentId)
    }
  }

  const [name, setName] = useState<string>(startName)
  const [parentId, setParentId] = useState<string>(startParent)
  const [sortOrder, setSortOrder] = useState<string>('0')
  const [buildSlot, setBuildSlot] = useState<string>(startSlot)
  const [error, setError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)
  const parentOptions = getParentOptions(categories, editingId)

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [onClose])

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    if (name.trim() === '') {
      setError('Tên danh mục không được để trống')
      return
    }
    const order = Number(sortOrder)
    if (isNaN(order) || order < 0) {
      setError('Thứ tự phải là số không âm')
      return
    }
    let newParentId: number | null = null
    if (parentId !== '') {
      newParentId = Number(parentId)
    }
    setSaving(true)
    try {
      if (editingId === null) {
        await createCategory({ name: name.trim(), sortOrder: order, parentId: newParentId, buildSlot: buildSlot })
        onSaved('Đã thêm danh mục', newParentId)
      } else if (newParentId === null) {
        await updateCategory(editingId, { name: name.trim(), moveToRoot: true, buildSlot: buildSlot })
        onSaved('Đã cập nhật danh mục', newParentId)
      } else {
        await updateCategory(editingId, { name: name.trim(), parentId: newParentId, buildSlot: buildSlot })
        onSaved('Đã cập nhật danh mục', newParentId)
      }
    } catch (err) {
      setError(getErrorText(err))
      setSaving(false)
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-drawer-title"
        className="flex h-full w-full max-w-md flex-col border-l border-line bg-card shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 id="category-drawer-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            {title}
          </h2>
          <button type="button" className="icon-button" aria-label="Đóng" onClick={onClose}>
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>
        <form onSubmit={handleSubmit} className="flex min-h-0 flex-1 flex-col">
          <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-5">
            {error !== '' && <Alert type="error" text={error} />}
            <FormField id="cat-name" label="Tên danh mục" value={name} autoFocus onChange={(event) => setName(event.target.value)} />
            <div>
              <label htmlFor="cat-parent" className={LABEL_CLASS}>
                Danh mục cha
              </label>
              <select id="cat-parent" className="input-field" value={parentId} onChange={(event) => setParentId(event.target.value)}>
                <option value="">(Danh mục gốc)</option>
                {parentOptions.map((item) => (
                  <option key={item.id} value={item.id}>
                    {'— '.repeat(item.level - 1) + item.name}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted">Cây danh mục có tối đa {MAX_CATEGORY_LEVEL} cấp.</p>
            </div>
            <div>
              <label htmlFor="cat-build-slot" className={LABEL_CLASS}>
                Nhóm Build PC
              </label>
              <select id="cat-build-slot" className="input-field" value={buildSlot} onChange={(event) => setBuildSlot(event.target.value)}>
                <option value="">Không dùng cho Build PC</option>
                {BUILD_SLOT_OPTIONS.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <p className="mt-1 text-xs text-muted">Chọn nhóm nếu sản phẩm trong danh mục này là linh kiện dùng để Build PC.</p>
            </div>
            {editingId === null && (
              <div>
                <FormField
                  id="cat-sort"
                  label="Thứ tự hiển thị"
                  type="number"
                  min={0}
                  value={sortOrder}
                  onChange={(event) => setSortOrder(event.target.value)}
                />
                <p className="mt-1 text-xs text-muted">Số nhỏ hơn được xếp trước.</p>
              </div>
            )}
          </div>
          <div className="flex justify-end gap-2 border-t border-line px-5 py-4">
            <Button type="button" onClick={onClose}>
              Hủy
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
          </div>
        </form>
      </div>
    </div>
  )
}
