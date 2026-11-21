import { Link } from 'react-router-dom'
import type { ReactNode } from 'react'

interface ButtonLinkProps {
  to: string
  variant?: 'primary' | 'secondary'
  className?: string
  children: ReactNode
}

export default function ButtonLink({ to, variant = 'secondary', className = '', children }: ButtonLinkProps) {
  let variantClass = 'btn-secondary'
  if (variant === 'primary') {
    variantClass = 'btn-primary'
  }
  return (
    <Link to={to} className={'btn ' + variantClass + ' ' + className}>
      {children}
    </Link>
  )
}
