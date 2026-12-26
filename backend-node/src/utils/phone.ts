export function normalizePhone(phone: string | null | undefined): string {
  if (phone === null || phone === undefined) {
    return ''
  }
  const digits = phone.replace(/\D/g, '')
  if (digits.startsWith('84') && digits.length === 11) {
    return '0' + digits.substring(2)
  }
  return digits
}
