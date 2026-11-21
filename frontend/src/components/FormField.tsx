import type { InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  id: string
}

export default function FormField({ label, id, ...rest }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
        {label}
      </label>
      <input id={id} className="input-field" {...rest} />
    </div>
  )
}
