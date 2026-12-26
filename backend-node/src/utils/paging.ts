export function fixPage(page: number): number {
  if (page < 0) {
    return 0
  }
  return page
}

export function fixSize(size: number): number {
  if (size < 1) {
    return 20
  }
  if (size > 100) {
    return 100
  }
  return size
}
