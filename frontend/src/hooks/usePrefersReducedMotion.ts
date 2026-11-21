export function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

export function isTouchOrSmallScreen(): boolean {
  if (typeof window === 'undefined' || !window.matchMedia) {
    return false
  }
  if (window.matchMedia('(hover: none)').matches) {
    return true
  }
  return window.innerWidth < 768
}
