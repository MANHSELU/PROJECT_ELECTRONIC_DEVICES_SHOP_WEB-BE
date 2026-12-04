import { useEffect, useState } from 'react'
import type { FocusEvent } from 'react'
import { searchCustomers } from '../../api/counterOrders'
import type { CustomerLookup } from '../../types/counterOrder'
import { getErrorText } from '../../utils/errors'
import FieldError from '../FieldError'

interface CustomerSuggestFieldProps {
  id: string
  label: string
  value: string
  enabled: boolean
  disabled?: boolean
  error?: string
  onLeave?: () => void
  onChange: (value: string) => void
  onPick: (customer: CustomerLookup) => void
}

export default function CustomerSuggestField({ id, label, value, enabled, disabled = false, error = '', onLeave, onChange, onPick }: CustomerSuggestFieldProps) {
  const [open, setOpen] = useState<boolean>(false)
  const [results, setResults] = useState<CustomerLookup[]>([])
  const [searchError, setSearchError] = useState<string>('')

  useEffect(() => {
    const text = value.trim()
    setResults([])
    setSearchError('')
    if (!open || !enabled || text.length < 2) {
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      try {
        const data = await searchCustomers(text)
        if (!cancelled) {
          setResults(data)
        }
      } catch (err) {
        if (!cancelled) {
          setSearchError(getErrorText(err))
        }
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [value, open, enabled])

  function handleChange(text: string) {
    setOpen(true)
    onChange(text)
  }

  function handlePick(customer: CustomerLookup) {
    setOpen(false)
    onPick(customer)
  }

  function handleBlur(event: FocusEvent<HTMLDivElement>) {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      setOpen(false)
      if (onLeave !== undefined) {
        onLeave()
      }
    }
  }

  const showList = open && enabled && (results.length > 0 || searchError !== '')

  return (
    <div className="relative" onBlur={handleBlur}>
      <label htmlFor={id} className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
        {label}
      </label>
      <input
        id={id}
        className="input-field"
        autoComplete="off"
        disabled={disabled}
        aria-invalid={error !== ''}
        value={value}
        onChange={(event) => handleChange(event.target.value)}
        onKeyDown={(event) => {
          if (event.key === 'Escape') {
            setOpen(false)
          }
        }}
      />
      <FieldError text={error} />
      {showList && (
        <div
          className="notch absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-auto border border-line bg-soft shadow-xl"
          onMouseDown={(event) => event.preventDefault()}
        >
          {searchError !== '' && <p className="p-3 text-sm text-danger">{searchError}</p>}
          {results.map((customer) => (
            <button
              key={customer.id}
              type="button"
              className="block w-full border-b border-line px-3 py-2 text-left text-sm hover:bg-card"
              onClick={() => handlePick(customer)}
            >
              <span className="block font-semibold text-heading">{customer.name}</span>
              {customer.phone !== null && <span className="mr-2 font-mono text-muted">{customer.phone}</span>}
              <span className="text-muted">{customer.email}</span>
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
