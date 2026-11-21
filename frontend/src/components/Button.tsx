import type { ButtonHTMLAttributes } from 'react'

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary'
}

export default function Button({ variant = 'secondary', className = '', ...rest }: ButtonProps) {
  let variantClass = 'btn-secondary'
  if (variant === 'primary') {
    variantClass = 'btn-primary'
  }
  return <button className={'btn ' + variantClass + ' ' + className} {...rest} />
}
