import { useRef } from 'react'
import type { MouseEvent } from 'react'
import { isTouchOrSmallScreen, prefersReducedMotion } from './usePrefersReducedMotion'

export function useTilt(maxDegree: number = 12) {
  const ref = useRef<HTMLDivElement>(null)

  function onMouseMove(event: MouseEvent<HTMLElement>) {
    const element = ref.current
    if (element === null || prefersReducedMotion() || isTouchOrSmallScreen()) {
      return
    }
    const box = event.currentTarget.getBoundingClientRect()
    const percentX = (event.clientX - box.left) / box.width - 0.5
    const percentY = (event.clientY - box.top) / box.height - 0.5
    const rotateY = percentX * maxDegree * 2
    const rotateX = -percentY * maxDegree * 2
    element.style.transform = 'rotateX(' + rotateX + 'deg) rotateY(' + rotateY + 'deg)'
  }

  function onMouseLeave() {
    const element = ref.current
    if (element === null) {
      return
    }
    element.style.transform = ''
  }

  return { ref, onMouseMove, onMouseLeave }
}
