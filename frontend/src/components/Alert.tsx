export default function Alert({ type, text }: { type: 'success' | 'error'; text: string }) {
  let colorClass = 'border-success text-success'
  let label = 'Thành công: '
  if (type === 'error') {
    colorClass = 'border-danger text-danger'
    label = 'Lỗi: '
  }
  return (
    <p role="alert" className={'notch-sm mb-4 border bg-soft p-3 text-sm ' + colorClass}>
      <strong>{label}</strong>
      {text}
    </p>
  )
}
