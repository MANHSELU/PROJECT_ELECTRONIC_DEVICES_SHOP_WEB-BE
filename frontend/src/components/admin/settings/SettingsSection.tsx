import type { ReactNode } from 'react'

interface SettingsSectionProps {
  id: string
  title: string
  description: string
  onFocus: (id: string) => void
  children: ReactNode
}

export default function SettingsSection({ id, title, description, onFocus, children }: SettingsSectionProps) {
  return (
    <section id={id} className="scroll-mt-20 rounded-lg border border-line bg-card" onFocus={() => onFocus(id)}>
      <div className="border-b border-line px-5 py-4">
        <h2 className="font-display text-lg font-bold uppercase tracking-wide text-heading">{title}</h2>
        <p className="text-sm text-muted">{description}</p>
      </div>
      <div className="space-y-5 p-5">{children}</div>
    </section>
  )
}
