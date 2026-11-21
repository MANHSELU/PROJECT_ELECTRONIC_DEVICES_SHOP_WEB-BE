import { formatPrice } from '../utils/formatPrice'

export default function Price({ value, className = '' }: { value: number; className?: string }) {
  return <span className={'font-mono font-semibold ' + className}>{formatPrice(value)}</span>
}
