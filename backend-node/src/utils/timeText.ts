export function timeText(value: string | null): string | null {
  if (value === null || !value.includes('.')) {
    return value
  }
  return value.replace(/0+$/, '').replace(/\.$/, '')
}
