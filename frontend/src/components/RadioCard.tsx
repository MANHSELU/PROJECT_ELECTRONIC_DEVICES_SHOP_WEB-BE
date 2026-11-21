import type { ReactNode } from 'react'

interface RadioCardProps {
  name: string
  checked: boolean
  onChange: () => void
  children: ReactNode
}

export default function RadioCard({ name, checked, onChange, children }: RadioCardProps) {
  let stateClass = 'border-line bg-card hover:border-accent'
  if (checked) {
    stateClass = 'border-accent bg-soft shadow-[0_0_14px_rgb(var(--color-glow)/0.35)]'
  }
  return (
    <label className={'notch-sm mb-2 flex cursor-pointer items-start gap-3 border p-3 text-sm text-ink transition-colors ' + stateClass}>
      <input type="radio" name={name} checked={checked} onChange={onChange} className="mt-0.5 shrink-0" />
      <span className="flex-1">{children}</span>
    </label>
  )
}
