interface ToastProps {
  type: 'success' | 'error' | 'info'
  text: string
}

function getBorderClass(type: string): string {
  if (type === 'success') {
    return 'border-success'
  }
  if (type === 'error') {
    return 'border-danger'
  }
  return 'border-info'
}

function getLabel(type: string): string {
  if (type === 'success') {
    return 'Thành công'
  }
  if (type === 'error') {
    return 'Lỗi'
  }
  return 'Thông báo'
}

export default function Toast({ type, text }: ToastProps) {
  return (
    <div
      className={
        'toast-item notch-sm border border-l-4 bg-card p-3 shadow-lg backdrop-blur ' + getBorderClass(type)
      }
    >
      <p className="font-display text-sm font-semibold uppercase tracking-wide text-heading">{getLabel(type)}</p>
      <p className="text-sm text-muted">{text}</p>
    </div>
  )
}
