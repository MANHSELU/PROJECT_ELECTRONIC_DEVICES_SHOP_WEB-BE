import { useEffect, useState } from 'react'
import { prefersReducedMotion } from './usePrefersReducedMotion'

export function useCountUp(target: number, start: boolean, duration: number = 1500): number {
  const [value, setValue] = useState<number>(0)

  useEffect(() => {
    if (!start) {
      return
    }
    if (prefersReducedMotion()) {
      setValue(target)
      return
    }
    let frameId = 0
    const startTime = performance.now()

    function step(now: number) {
      const progress = Math.min((now - startTime) / duration, 1)
      const eased = 1 - Math.pow(1 - progress, 3)
      setValue(Math.round(target * eased))
      if (progress < 1) {
        frameId = requestAnimationFrame(step)
      }
    }

    frameId = requestAnimationFrame(step)
    return () => cancelAnimationFrame(frameId)
  }, [target, start, duration])

  return value
}
