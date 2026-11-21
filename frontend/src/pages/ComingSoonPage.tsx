import ButtonLink from '../components/ButtonLink'

export default function ComingSoonPage({ title }: { title: string }) {
  return (
    <div className="mx-auto max-w-6xl px-4 py-20 text-center">
      <p className="text-gradient font-display text-7xl font-bold md:text-8xl">404</p>
      <h1 className="mt-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">{title}</h1>
      <p className="mt-2 text-muted">Sắp ra mắt (coming soon).</p>
      <div className="mt-6">
        <ButtonLink to="/" variant="primary">
          Về trang chủ
        </ButtonLink>
      </div>
    </div>
  )
}
