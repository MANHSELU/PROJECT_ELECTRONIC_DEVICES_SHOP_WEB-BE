import type { FlatCategory } from '../../../utils/categoryTree'
import Button from '../../Button'

interface DeleteCategoryDialogProps {
  category: FlatCategory
  deleting: boolean
  onCancel: () => void
  onConfirm: () => void
}

export default function DeleteCategoryDialog({ category, deleting, onCancel, onConfirm }: DeleteCategoryDialogProps) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onCancel}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="category-delete-title"
        className="notch w-full max-w-md border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <h2 id="category-delete-title" className="mb-2 font-display text-lg font-bold uppercase tracking-wide text-heading">
          Xóa danh mục
        </h2>
        <p className="text-ink">
          Bạn có chắc muốn xóa danh mục <strong>{category.name}</strong>?
        </p>
        <p className="mt-1 text-sm text-muted">Chỉ xóa được danh mục không còn danh mục con và không còn sản phẩm.</p>
        <div className="mt-4 flex justify-end gap-2">
          <Button type="button" onClick={onCancel} autoFocus>
            Hủy
          </Button>
          <button type="button" className="btn bg-danger text-on-fill" disabled={deleting} onClick={onConfirm}>
            {deleting ? 'Đang xóa...' : 'Xóa danh mục'}
          </button>
        </div>
      </div>
    </div>
  )
}
