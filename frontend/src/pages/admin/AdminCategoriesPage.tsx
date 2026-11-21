import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createCategory, deleteCategory, getCategoryTree, updateCategory } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import { useToast } from '../../context/ToastContext'
import type { CategoryNode } from '../../types/admin'

const MAX_LEVEL = 3

// Một dòng phẳng của cây (để vẽ danh sách thụt lề)
interface FlatCategory {
  id: number
  name: string
  level: number
  parentId: number | null
  childCount: number
}

// Duyệt cây thành danh sách phẳng, level bắt đầu từ 1
function flattenTree(nodes: CategoryNode[], level: number, parentId: number | null, result: FlatCategory[]) {
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i]
    result.push({ id: node.id, name: node.name, level: level, parentId: parentId, childCount: node.children.length })
    flattenTree(node.children, level + 1, node.id, result)
  }
}

// Lấy id của một danh mục và toàn bộ con cháu (để không cho chuyển vào chính nó)
function collectIds(list: FlatCategory[], rootId: number): number[] {
  const ids: number[] = [rootId]
  let changed = true
  while (changed) {
    changed = false
    for (let i = 0; i < list.length; i++) {
      const item = list[i]
      if (item.parentId !== null && ids.includes(item.parentId) && !ids.includes(item.id)) {
        ids.push(item.id)
        changed = true
      }
    }
  }
  return ids
}

// Độ sâu của cây con (1 = chỉ có chính nó) để kiểm tra tối đa 3 cấp khi chuyển
function subtreeDepth(list: FlatCategory[], rootId: number): number {
  const ids = collectIds(list, rootId)
  let rootLevel = 1
  let maxLevel = 1
  for (let i = 0; i < list.length; i++) {
    if (list[i].id === rootId) {
      rootLevel = list[i].level
    }
  }
  for (let i = 0; i < list.length; i++) {
    if (ids.includes(list[i].id) && list[i].level > maxLevel) {
      maxLevel = list[i].level
    }
  }
  return maxLevel - rootLevel + 1
}

export default function AdminCategoriesPage() {
  const { showToast } = useToast()
  const [tree, setTree] = useState<CategoryNode[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Form dùng chung cho thêm / sửa. editingId = null nghĩa là đang thêm
  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState<string>('')
  const [parentId, setParentId] = useState<string>('')
  const [sortOrder, setSortOrder] = useState<string>('0')
  const [formError, setFormError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  const flat: FlatCategory[] = []
  flattenTree(tree, 1, null, flat)

  async function loadTree() {
    setLoading(true)
    try {
      const data = await getCategoryTree()
      setTree(data)
      setError('')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không tải được danh mục')
    }
    setLoading(false)
  }

  useEffect(() => {
    loadTree()
  }, [])

  // Mở form thêm (có thể gắn sẵn danh mục cha)
  function openAdd(parent: number | null) {
    setEditingId(null)
    setName('')
    setParentId(parent === null ? '' : String(parent))
    setSortOrder('0')
    setFormError('')
    setFormOpen(true)
  }

  // Mở form sửa tên / chuyển cha
  function openEdit(item: FlatCategory) {
    setEditingId(item.id)
    setName(item.name)
    setParentId(item.parentId === null ? '' : String(item.parentId))
    setSortOrder('0')
    setFormError('')
    setFormOpen(true)
  }

  // Các danh mục được chọn làm cha: không phải chính nó/con cháu, và không vượt 3 cấp
  function getParentOptions(): FlatCategory[] {
    const options: FlatCategory[] = []
    let blockedIds: number[] = []
    let depth = 1
    if (editingId !== null) {
      blockedIds = collectIds(flat, editingId)
      depth = subtreeDepth(flat, editingId)
    }
    for (let i = 0; i < flat.length; i++) {
      const item = flat[i]
      if (blockedIds.includes(item.id)) {
        continue
      }
      if (item.level + depth > MAX_LEVEL) {
        continue
      }
      options.push(item)
    }
    return options
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    if (name.trim() === '') {
      setFormError('Tên danh mục không được để trống')
      return
    }
    const order = Number(sortOrder)
    if (isNaN(order) || order < 0) {
      setFormError('Thứ tự phải là số không âm')
      return
    }
    setSaving(true)
    try {
      if (editingId === null) {
        const body = { name: name.trim(), sortOrder: order, parentId: parentId === '' ? null : Number(parentId) }
        await createCategory(body)
        showToast('success', 'Đã thêm danh mục')
      } else {
        if (parentId === '') {
          await updateCategory(editingId, { name: name.trim(), moveToRoot: true })
        } else {
          await updateCategory(editingId, { name: name.trim(), parentId: Number(parentId) })
        }
        showToast('success', 'Đã cập nhật danh mục')
      }
      setFormOpen(false)
      await loadTree()
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Lưu thất bại')
    }
    setSaving(false)
  }

  async function handleDelete(item: FlatCategory) {
    if (!window.confirm('Xóa danh mục "' + item.name + '"?')) {
      return
    }
    try {
      await deleteCategory(item.id)
      showToast('success', 'Đã xóa danh mục')
      await loadTree()
    } catch (err) {
      // Backend trả lỗi nếu còn danh mục con hoặc còn sản phẩm
      showToast('error', err instanceof Error ? err.message : 'Không xóa được danh mục')
    }
  }

  const parentOptions = formOpen ? getParentOptions() : []

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Danh mục</h1>
        <Button type="button" variant="primary" onClick={() => openAdd(null)}>
          Thêm danh mục
        </Button>
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      {formOpen && (
        <form onSubmit={handleSubmit} className="mb-6 max-w-md space-y-3 rounded-lg border border-slate-200 bg-white p-4">
          <h2 className="font-semibold text-navy">{editingId === null ? 'Thêm danh mục' : 'Sửa danh mục'}</h2>
          {formError !== '' && <Alert type="error" text={formError} />}
          <FormField id="cat-name" label="Tên danh mục" value={name} onChange={(e) => setName(e.target.value)} />
          <div>
            <label htmlFor="cat-parent" className="mb-1 block text-sm font-semibold text-ink">
              Danh mục cha
            </label>
            <select id="cat-parent" className="input-field" value={parentId} onChange={(e) => setParentId(e.target.value)}>
              <option value="">(Danh mục gốc)</option>
              {parentOptions.map((item) => (
                <option key={item.id} value={item.id}>
                  {'— '.repeat(item.level - 1) + item.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-muted">Tối đa {MAX_LEVEL} cấp.</p>
          </div>
          {editingId === null && (
            <FormField
              id="cat-sort"
              label="Thứ tự hiển thị"
              type="number"
              min={0}
              value={sortOrder}
              onChange={(e) => setSortOrder(e.target.value)}
            />
          )}
          <div className="flex gap-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu'}
            </Button>
            <Button type="button" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
          </div>
        </form>
      )}

      {loading && <p className="text-muted">Đang tải...</p>}

      {!loading && flat.length === 0 && <p className="text-muted">Chưa có danh mục nào.</p>}

      {!loading && flat.length > 0 && (
        <ul className="rounded-lg border border-slate-200 bg-white">
          {flat.map((item) => (
            <li
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 px-4 py-2 last:border-b-0"
              style={{ paddingLeft: 16 + (item.level - 1) * 24 }}
            >
              <span>
                {item.name}
                <span className="ml-2 text-xs text-muted">(cấp {item.level})</span>
              </span>
              <span className="flex gap-3 text-sm">
                {item.level < MAX_LEVEL && (
                  <button type="button" className="text-info hover:underline" onClick={() => openAdd(item.id)}>
                    Thêm con
                  </button>
                )}
                <button type="button" className="text-info hover:underline" onClick={() => openEdit(item)}>
                  Sửa / chuyển
                </button>
                <button type="button" className="text-danger hover:underline" onClick={() => handleDelete(item)}>
                  Xóa
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
