import { useEffect, useState } from 'react'
import { deleteCategory, getCategoryTree } from '../../api/admin'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import CategoryDrawer from '../../components/admin/categories/CategoryDrawer'
import CategoryTable from '../../components/admin/categories/CategoryTable'
import DeleteCategoryDialog from '../../components/admin/categories/DeleteCategoryDialog'
import { useToast } from '../../context/ToastContext'
import type { CategoryNode } from '../../types/admin'
import { flattenTree, getVisibleRows } from '../../utils/categoryTree'
import type { FlatCategory } from '../../utils/categoryTree'
import { getErrorText } from '../../utils/errors'

export default function AdminCategoriesPage() {
  const { showToast } = useToast()
  const [tree, setTree] = useState<CategoryNode[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [keyword, setKeyword] = useState<string>('')
  const [collapsedIds, setCollapsedIds] = useState<number[]>([])

  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editing, setEditing] = useState<FlatCategory | null>(null)
  const [startParentId, setStartParentId] = useState<number | null>(null)
  const [removing, setRemoving] = useState<FlatCategory | null>(null)
  const [deleting, setDeleting] = useState<boolean>(false)

  const flat: FlatCategory[] = []
  flattenTree(tree, 1, null, flat)
  const rows = getVisibleRows(flat, collapsedIds, keyword)

  async function loadTree() {
    try {
      const data = await getCategoryTree()
      setTree(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadTree()
  }, [])

  function openForm(category: FlatCategory | null, parentId: number | null) {
    setEditing(category)
    setStartParentId(parentId)
    setFormOpen(true)
  }

  function closeForm() {
    setFormOpen(false)
  }

  function toggle(id: number) {
    if (collapsedIds.includes(id)) {
      setCollapsedIds(collapsedIds.filter((item) => item !== id))
    } else {
      setCollapsedIds([...collapsedIds, id])
    }
  }

  function collapseAll() {
    const ids: number[] = []
    for (const item of flat) {
      if (item.childCount > 0) {
        ids.push(item.id)
      }
    }
    setCollapsedIds(ids)
  }

  async function handleSaved(message: string, parentId: number | null) {
    setFormOpen(false)
    showToast('success', message)
    setCollapsedIds((old) => old.filter((item) => item !== parentId))
    await loadTree()
  }

  async function handleDelete() {
    if (removing === null) {
      return
    }
    setDeleting(true)
    try {
      await deleteCategory(removing.id)
      showToast('success', 'Đã xóa danh mục')
      await loadTree()
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setDeleting(false)
    setRemoving(null)
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Danh mục sản phẩm</h1>
          <p className="text-sm text-muted">Sắp xếp nhóm hàng theo cấp cha, con và gắn nhóm Build PC.</p>
        </div>
        <Button type="button" variant="primary" onClick={() => openForm(null, null)}>
          Thêm danh mục
        </Button>
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      <div className="mb-3 flex flex-wrap items-center gap-2">
        <label htmlFor="category-search" className="sr-only">
          Tìm danh mục
        </label>
        <input
          id="category-search"
          type="search"
          className="input-field max-w-sm"
          placeholder="Tìm theo tên danh mục"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button type="button" onClick={() => setCollapsedIds([])}>
          Mở tất cả
        </Button>
        <Button type="button" onClick={collapseAll}>
          Thu gọn
        </Button>
        <span className="ml-auto text-sm text-muted">{flat.length} danh mục</span>
      </div>

      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && flat.length === 0 && <p className="text-muted">Chưa có danh mục nào.</p>}
      {!loading && flat.length > 0 && rows.length === 0 && <p className="text-muted">Không tìm thấy danh mục phù hợp.</p>}
      {!loading && rows.length > 0 && (
        <CategoryTable
          rows={rows}
          collapsedIds={collapsedIds}
          searching={keyword.trim() !== ''}
          onToggle={toggle}
          onAddChild={(category) => openForm(null, category.id)}
          onEdit={(category) => openForm(category, null)}
          onDelete={setRemoving}
        />
      )}

      {formOpen && (
        <CategoryDrawer categories={flat} editing={editing} startParentId={startParentId} onClose={closeForm} onSaved={handleSaved} />
      )}
      {removing !== null && (
        <DeleteCategoryDialog category={removing} deleting={deleting} onCancel={() => setRemoving(null)} onConfirm={handleDelete} />
      )}
    </div>
  )
}
