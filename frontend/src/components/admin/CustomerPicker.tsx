import { useEffect, useState } from 'react'
import { searchCustomers } from '../../api/counterOrders'
import type { CustomerLookup } from '../../types/counterOrder'
import { getErrorText } from '../../utils/errors'

interface CustomerPickerProps {
  onPick: (customer: CustomerLookup) => void
  disabled?: boolean
}

export default function CustomerPicker({ onPick, disabled = false }: CustomerPickerProps) {
  const [keyword, setKeyword] = useState<string>('')
  const [results, setResults] = useState<CustomerLookup[]>([])
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    const text = keyword.trim()
    if (text === '') {
      setResults([])
      setError('')
      return
    }
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const data = await searchCustomers(text)
        if (!cancelled) {
          setResults(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorText(err))
        }
      }
      if (!cancelled) {
        setLoading(false)
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [keyword])

  function handlePick(customer: CustomerLookup) {
    onPick(customer)
    setKeyword('')
    setResults([])
  }

  return (
    <div className="relative">
      <label htmlFor="customer-picker-input" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
        Tìm khách có tài khoản
      </label>
      <input
        id="customer-picker-input"
        type="search"
        className="input-field"
        placeholder="Gõ tên, email hoặc số điện thoại..."
        autoComplete="off"
        disabled={disabled}
        value={keyword}
        onChange={(event) => setKeyword(event.target.value)}
      />
      {keyword.trim() !== '' && (
        <div className="notch absolute left-0 right-0 z-30 mt-1 max-h-72 overflow-auto border border-line bg-soft shadow-xl">
          {loading && <p className="p-3 text-sm text-muted">Đang tìm...</p>}
          {error !== '' && <p className="p-3 text-sm text-danger">{error}</p>}
          {!loading && error === '' && results.length === 0 && <p className="p-3 text-sm text-muted">Không tìm thấy khách hàng.</p>}
          {results.map((customer) => (
            <button
              key={customer.id}
              type="button"
              className="block w-full border-b border-line px-3 py-2 text-left text-sm hover:bg-card"
              onClick={() => handlePick(customer)}
            >
              <span className="font-semibold text-heading">{customer.name}</span>
              <span className="ml-2 text-muted">{customer.email}</span>
              {customer.phone !== null && <span className="ml-2 font-mono text-muted">{customer.phone}</span>}
            </button>
          ))}
        </div>
      )}
    </div>
  )
}
