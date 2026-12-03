import Button from '../../Button'

interface SaveBarProps {
  saving: boolean
  onReset: () => void
}

export default function SaveBar({ saving, onReset }: SaveBarProps) {
  return (
    <div className="sticky bottom-0 z-10 flex flex-wrap items-center justify-between gap-3 rounded-lg border border-warning bg-card px-5 py-3 shadow-xl">
      <p className="text-sm font-semibold text-warning">Bạn có thay đổi chưa lưu.</p>
      <div className="flex gap-2">
        <Button type="button" onClick={onReset} disabled={saving}>
          Hủy thay đổi
        </Button>
        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </Button>
      </div>
    </div>
  )
}
