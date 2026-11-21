import type { ReactNode } from 'react'
import { useReveal } from '../hooks/useReveal'

interface RevealProps {
  delay?: number
  className?: string
  children: ReactNode
}

export default function Reveal({ delay = 0, className = '', children }: RevealProps) {
  const [ref, visible] = useReveal()
  let stateClass = 'reveal'
  if (visible) {
    stateClass = 'reveal reveal-in'
  }
  return (
    <div ref={ref} className={stateClass + ' ' + className} style={{ transitionDelay: delay + 'ms' }}>
      {children}
    </div>
  )
}
