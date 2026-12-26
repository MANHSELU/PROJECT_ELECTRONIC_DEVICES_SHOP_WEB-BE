import { createHmac, timingSafeEqual } from 'node:crypto'

export type VnpayParams = Record<string, string | null | undefined>

function encode(text: string): string {
  return encodeURIComponent(text.replace(/[^\x00-\x7F]/gu, '?'))
    .replaceAll('%20', '+')
    .replaceAll('!', '%21')
    .replaceAll('~', '%7E')
    .replaceAll("'", '%27')
    .replaceAll('(', '%28')
    .replaceAll(')', '%29')
}

export function buildQuery(params: VnpayParams): string {
  const parts: string[] = []
  for (const key of Object.keys(params).sort()) {
    const value = params[key]
    if (value) {
      parts.push(encode(key) + '=' + encode(value))
    }
  }
  return parts.join('&')
}

export function hmacSha512(secret: string, data: string): string {
  return createHmac('sha512', secret).update(data, 'utf8').digest('hex')
}

export function buildPaymentUrl(payUrl: string, params: VnpayParams, secret: string): string {
  const query = buildQuery(params)
  return payUrl + '?' + query + '&vnp_SecureHash=' + hmacSha512(secret, query)
}

export function isSignedParam(key: string): boolean {
  return key.startsWith('vnp_') && key !== 'vnp_SecureHash' && key !== 'vnp_SecureHashType'
}

export function verifySignature(params: VnpayParams, secret: string): boolean {
  const receivedHash = params.vnp_SecureHash
  if (receivedHash === null || receivedHash === undefined || secret === '') {
    return false
  }
  const data: VnpayParams = {}
  for (const key of Object.keys(params)) {
    if (isSignedParam(key)) {
      data[key] = params[key]
    }
  }
  const expected = Buffer.from(hmacSha512(secret, buildQuery(data)))
  const received = Buffer.from(receivedHash.toLowerCase())
  return expected.length === received.length && timingSafeEqual(expected, received)
}
