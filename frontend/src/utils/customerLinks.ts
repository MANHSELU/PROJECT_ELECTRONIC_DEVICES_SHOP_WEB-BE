export function normalizePhone(phone: string | null): string {
  if (phone === null) {
    return ''
  }
  let digits = ''
  for (let i = 0; i < phone.length; i++) {
    const letter = phone.charAt(i)
    if (letter >= '0' && letter <= '9') {
      digits = digits + letter
    }
  }
  if (digits.startsWith('84') && digits.length === 11) {
    digits = '0' + digits.slice(2)
  }
  return digits
}

export function getCustomerProfilePath(phone: string | null, userId: number | null): string | null {
  if (userId !== null) {
    return '/admin/customers/u' + userId
  }
  const key = normalizePhone(phone)
  if (key === '') {
    return null
  }
  return '/admin/customers/' + key
}

export function getZaloLink(phone: string): string {
  return 'https://zalo.me/' + normalizePhone(phone)
}

export function getTodayText(): string {
  const today = new Date()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return today.getFullYear() + '-' + month + '-' + day
}
