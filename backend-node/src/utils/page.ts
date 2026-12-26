export function toPage<T>(items: T[], page: number, size: number, totalElements: number) {
  return {
    items: items,
    page: page,
    size: size,
    totalElements: totalElements,
    totalPages: Math.ceil(totalElements / size),
  }
}
