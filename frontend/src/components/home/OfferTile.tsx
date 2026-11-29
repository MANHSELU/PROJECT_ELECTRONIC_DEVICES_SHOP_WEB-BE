import type { ReactNode } from 'react'

interface OfferTileProps {
  label: string
  title: string
  iconPath: string
  children: ReactNode
}

export default function OfferTile({ label, title, iconPath, children }: OfferTileProps) {
  return (
    <div className="gradient-card flex h-full flex-col p-5">
      <div className="flex items-center gap-3">
        <span className="flex h-11 w-11 shrink-0 items-center justify-center bg-soft text-accent">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" aria-hidden="true">
            <path d={iconPath} />
          </svg>
        </span>
        <div>
          <p className="font-display text-xs font-semibold uppercase tracking-widest text-accent">{label}</p>
          <h3 className="font-display text-lg font-semibold uppercase tracking-wide text-heading">{title}</h3>
        </div>
      </div>
      <div className="mt-4 flex flex-1 flex-col text-sm text-muted">{children}</div>
    </div>
  )
}
