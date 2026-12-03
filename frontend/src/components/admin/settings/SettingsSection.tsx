import type { ReactNode } from 'react'

interface SettingsSectionProps {
  title: string
  description: string
  children: ReactNode
}

export default function SettingsSection({ title, description, children }: SettingsSectionProps) {
  return (
    <section className="grid gap-4 border-b border-line p-5 last:border-b-0 lg:grid-cols-[18rem_minmax(0,1fr)] lg:gap-8">
      <div>
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-heading">{title}</h2>
        <p className="mt-1 text-sm text-muted">{description}</p>
      </div>
      <div className="grid items-start gap-5 md:grid-cols-2 xl:grid-cols-3">{children}</div>
    </section>
  )
}
