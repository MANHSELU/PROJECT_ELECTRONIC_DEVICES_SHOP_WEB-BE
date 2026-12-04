import type { InputHTMLAttributes } from 'react'
import FieldError from './FieldError'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  id: string
  error?: string
}

export default function FormField({ label, id, error = '', ...rest }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
        {label}
      </label>
      <input id={id} className="input-field" aria-invalid={error !== ''} {...rest} />
      <FieldError text={error} />
    </div>
  )
}
