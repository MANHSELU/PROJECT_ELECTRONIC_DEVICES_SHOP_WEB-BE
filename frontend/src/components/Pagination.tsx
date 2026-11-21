import Button from './Button'

interface PaginationProps {
  page: number
  totalPages: number
  onChange: (page: number) => void
}

// Phân trang đơn giản: Trước / Sau (page bắt đầu từ 0)
export default function Pagination({ page, totalPages, onChange }: PaginationProps) {
  if (totalPages <= 1) {
    return null
  }
  return (
    <nav className="mt-6 flex items-center justify-center gap-4" aria-label="Phân trang">
      <Button type="button" disabled={page <= 0} onClick={() => onChange(page - 1)}>
        Trang trước
      </Button>
      <span className="font-mono text-sm text-muted">
        {page + 1} / {totalPages}
      </span>
      <Button type="button" disabled={page >= totalPages - 1} onClick={() => onChange(page + 1)}>
        Trang sau
      </Button>
    </nav>
  )
}
