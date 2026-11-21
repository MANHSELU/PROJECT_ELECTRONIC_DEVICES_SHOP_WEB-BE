// Trang tạm cho các màn hình chưa làm (worker khác sẽ thay thế)
export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-16 text-center">
      <h1 className="text-2xl font-bold text-heading">{title}</h1>
      <p className="mt-2 text-muted">Sắp ra mắt (coming soon).</p>
    </div>
  )
}
