interface SectionTitleProps {
  title: string
  subtitle?: string
}

export default function SectionTitle({ title, subtitle }: SectionTitleProps) {
  return (
    <div className="mb-6">
      <div className="flex items-center gap-3">
        <span className="h-7 w-1.5 bg-brand-gradient" aria-hidden="true" />
        <h2 className="font-display text-xl font-bold uppercase tracking-wide text-heading md:text-2xl">{title}</h2>
        <span className="h-px flex-1 bg-line" aria-hidden="true" />
      </div>
      {subtitle && <p className="mt-2 pl-4 text-sm text-muted">{subtitle}</p>}
    </div>
  )
}
