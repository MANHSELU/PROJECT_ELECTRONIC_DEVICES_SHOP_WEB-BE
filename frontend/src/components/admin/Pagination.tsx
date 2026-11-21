import Button from '../Button'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

// Nút trang trước / sau (trang đếm từ 0)
export default function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  return (
    <div className="mt-4 flex items-center justify-center gap-3">
      <Button type="button" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Trang trước
      </Button>
      <span className="text-sm text-muted">
        Trang {page + 1} / {totalPages}
      </span>
      <Button type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Trang sau
      </Button>
    </div>
  )
}
