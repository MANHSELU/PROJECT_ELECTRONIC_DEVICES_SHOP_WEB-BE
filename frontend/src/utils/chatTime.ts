function pad(value: number): string {
  return String(value).padStart(2, '0')
}

export function getDayKey(value: string): string {
  const date = new Date(value)
  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate())
}

export function getDayLabel(value: string): string {
  const date = new Date(value)
  const today = new Date()
  const yesterday = new Date()
  yesterday.setDate(today.getDate() - 1)
  if (date.toDateString() === today.toDateString()) {
    return 'Hôm nay'
  }
  if (date.toDateString() === yesterday.toDateString()) {
    return 'Hôm qua'
  }
  return pad(date.getDate()) + '/' + pad(date.getMonth() + 1) + '/' + date.getFullYear()
}

export function getTimeText(value: string): string {
  const date = new Date(value)
  return pad(date.getHours()) + ':' + pad(date.getMinutes())
}

export function getShortTime(value: string): string {
  const label = getDayLabel(value)
  if (label === 'Hôm nay') {
    return getTimeText(value)
  }
  if (label === 'Hôm qua') {
    return label
  }
  const date = new Date(value)
  if (date.getFullYear() === new Date().getFullYear()) {
    return label.slice(0, 5)
  }
  return label
}
