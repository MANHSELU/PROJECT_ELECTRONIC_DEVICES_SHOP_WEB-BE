// Đổi chuỗi ngày giờ ISO thành dạng dd/mm/yyyy hh:mm
export function formatDateTime(value: string): string {
  const date = new Date(value)
  if (isNaN(date.getTime())) {
    return value
  }
  const day = String(date.getDate()).padStart(2, '0')
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const hour = String(date.getHours()).padStart(2, '0')
  const minute = String(date.getMinutes()).padStart(2, '0')
  return day + '/' + month + '/' + date.getFullYear() + ' ' + hour + ':' + minute
}

export function formatDay(value: string | null): string {
  if (value === null || value === '') {
    return ''
  }
  const parts = value.slice(0, 10).split('-')
  if (parts.length !== 3) {
    return value
  }
  return parts[2] + '/' + parts[1] + '/' + parts[0]
}
