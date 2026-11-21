import { useCountUp } from '../hooks/useCountUp'
import { useReveal } from '../hooks/useReveal'

export interface StatItem {
  label: string
  value: number
  suffix?: string
}

function StatBox({ item, start }: { item: StatItem; start: boolean }) {
  const number = useCountUp(item.value, start)
  return (
    <div className="px-4 py-6 text-center">
      <p className="font-mono text-3xl font-bold text-accent md:text-4xl">
        {number}
        {item.suffix}
      </p>
      <p className="mt-1 font-display text-sm uppercase tracking-wide text-muted">{item.label}</p>
    </div>
  )
}

export default function StatsStrip({ items }: { items: StatItem[] }) {
  const [ref, visible] = useReveal()

  return (
    <div ref={ref} className="mx-auto grid max-w-6xl grid-cols-2 divide-line md:grid-cols-4 md:divide-x">
      {items.map((item) => (
        <StatBox key={item.label} item={item} start={visible} />
      ))}
    </div>
  )
}
