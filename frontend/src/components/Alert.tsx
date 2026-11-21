// Hộp thông báo trong form (kèm chữ, không chỉ dùng màu)
export default function Alert({ type, text }: { type: 'success' | 'error'; text: string }) {
  let colorClass = 'border-success text-success'
  let label = 'Thành công: '
  if (type === 'error') {
    colorClass = 'border-danger text-danger'
    label = 'Lỗi: '
  }
  return (
    <p role="alert" className={'mb-4 rounded border bg-white p-3 text-sm ' + colorClass}>
      <strong>{label}</strong>
      {text}
    </p>
  )
}
