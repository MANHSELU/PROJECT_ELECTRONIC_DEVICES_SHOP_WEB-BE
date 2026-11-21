import type { InputHTMLAttributes } from 'react'

interface FormFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string
  id: string
}

// Một ô nhập có nhãn (label gắn với input để hỗ trợ trình đọc màn hình)
export default function FormField({ label, id, ...rest }: FormFieldProps) {
  return (
    <div>
      <label htmlFor={id} className="mb-1 block text-sm font-semibold text-ink">
        {label}
      </label>
      <input id={id} className="input-field" {...rest} />
    </div>
  )
}
