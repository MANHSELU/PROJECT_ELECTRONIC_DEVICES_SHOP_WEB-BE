import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

// Nút dùng chung. primary (cam) chỉ dùng cho hành động chính của màn hình
export default function Button({ variant = 'secondary', className = '', ...rest }: ButtonProps) {
  let colorClass = 'border border-navy bg-white text-navy hover:bg-slate-100'
  if (variant === 'primary') {
    colorClass = 'bg-accent text-white hover:bg-accent-hover'
  }
  const baseClass =
    'rounded px-4 py-2 font-semibold transition-colors duration-150 active:translate-y-px disabled:cursor-not-allowed disabled:opacity-60'
  return <button className={baseClass + ' ' + colorClass + ' ' + className} {...rest} />
}
