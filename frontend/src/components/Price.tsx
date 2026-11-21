import { formatPrice } from '../utils/formatPrice'

// Hiển thị giá bằng font đơn cách để số thẳng hàng
export default function Price({ value, className = '' }: { value: number; className?: string }) {
  return <span className={'font-mono font-semibold ' + className}>{formatPrice(value)}</span>
}
