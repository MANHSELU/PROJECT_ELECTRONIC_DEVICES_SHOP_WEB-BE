import type { MouseEvent } from 'react'

export function useSpotlight() {
  function onMouseMove(event: MouseEvent<HTMLElement>) {
    const box = event.currentTarget.getBoundingClientRect()
    const x = event.clientX - box.left
    const y = event.clientY - box.top
    event.currentTarget.style.setProperty('--mx', x + 'px')
    event.currentTarget.style.setProperty('--my', y + 'px')
  }

  return { onMouseMove }
}
