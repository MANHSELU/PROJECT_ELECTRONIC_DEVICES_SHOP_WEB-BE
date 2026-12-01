import { useEffect } from 'react'
import { useSearchParams } from 'react-router-dom'
import { getCustomerProfile } from '../api/customers'
import type { CustomerProfileSummary } from '../types/customer'

export function useCustomerPrefill(onLoaded: (info: CustomerProfileSummary) => void) {
  const [searchParams] = useSearchParams()
  const customerKey = searchParams.get('customerKey')

  useEffect(() => {
    if (customerKey === null || customerKey === '') {
      return
    }
    const key = customerKey
    let cancelled = false
    async function loadCustomer() {
      try {
        const data = await getCustomerProfile(key)
        if (!cancelled) {
          onLoaded(data.info)
        }
      } catch (err) {
        cancelled = true
      }
    }
    loadCustomer()
    return () => {
      cancelled = true
    }
  }, [customerKey])
}
