import { useState } from 'react'
import type { ActiveVoucher } from '../../types/home'
import { formatPrice } from '../../utils/formatPrice'

function getDiscountText(voucher: ActiveVoucher): string {
  if (voucher.type === 'PERCENT') {
    let text = 'Giảm ' + voucher.value + '%'
    if (voucher.maxDiscount !== null && voucher.maxDiscount > 0) {
      text = text + ' tối đa ' + formatPrice(voucher.maxDiscount)
    }
    return text
  }
  return 'Giảm ' + formatPrice(voucher.value)
}

function getMinOrderText(voucher: ActiveVoucher): string {
  if (voucher.minOrderAmount === null || voucher.minOrderAmount <= 0) {
    return 'Áp dụng cho mọi đơn hàng'
  }
  return 'Cho đơn từ ' + formatPrice(voucher.minOrderAmount)
}

export default function VoucherTicket({ voucher }: { voucher: ActiveVoucher }) {
  const [copyMessage, setCopyMessage] = useState<string>('')

  async function handleCopy() {
    if (!navigator.clipboard) {
      setCopyMessage('Hãy chép mã thủ công')
      return
    }
    try {
      await navigator.clipboard.writeText(voucher.code)
      setCopyMessage('Đã chép')
    } catch (error) {
      setCopyMessage('Hãy chép mã thủ công')
    }
    setTimeout(() => setCopyMessage(''), 2500)
  }

  return (
    <div className="flex flex-1 flex-col gap-3">
      <p className="font-semibold text-ink">{getDiscountText(voucher)}</p>
      <p>{getMinOrderText(voucher)}</p>
      <div className="mt-auto flex items-stretch gap-2">
        <span className="notch-sm flex flex-1 items-center justify-center border border-dashed border-accent bg-soft px-3 py-2 font-mono text-base font-bold tracking-widest text-heading">
          {voucher.code}
        </span>
        <button type="button" onClick={handleCopy} className="btn btn-secondary text-sm">
          Sao chép
        </button>
      </div>
      <p className="min-h-[1.25rem] text-xs font-semibold text-success" aria-live="polite">
        {copyMessage}
      </p>
    </div>
  )
}
