// Định dạng tiền VND, ví dụ 1250000 -> "1.250.000 ₫"
export function formatPrice(value: number): string {
  const text = Math.round(value).toString()
  let result = ''
  let count = 0
  // Duyệt từ phải sang trái, cứ 3 số thì chèn dấu chấm
  for (let i = text.length - 1; i >= 0; i--) {
    result = text[i] + result
    count = count + 1
    if (count % 3 === 0 && i > 0) {
      result = '.' + result
    }
  }
  return result + ' ₫'
}
