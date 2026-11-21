import type { ReactNode } from 'react'

export default function AuthCard({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="relative mx-auto max-w-md px-4 py-12">
      <div className="hero-grid-wrap opacity-60" aria-hidden="true">
        <div className="hero-grid" />
      </div>
      <div className="gradient-card relative z-10">
        <div className="m-px p-6 md:p-8">
          <h1 className="mb-5 flex items-center gap-3 font-display text-2xl font-bold uppercase tracking-wide text-heading">
            <span className="h-7 w-1.5 bg-brand-gradient" aria-hidden="true" />
            {title}
          </h1>
          {children}
        </div>
      </div>
    </div>
  )
}
