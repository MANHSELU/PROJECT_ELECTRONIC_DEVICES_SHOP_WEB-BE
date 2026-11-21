import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'
import Toast from '../components/Toast'

type ToastType = 'success' | 'error' | 'info'

interface ToastItem {
  id: number
  type: ToastType
  text: string
}

interface ToastContextValue {
  showToast: (type: ToastType, text: string) => void
}

const ToastContext = createContext<ToastContextValue | null>(null)

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  function showToast(type: ToastType, text: string) {
    const id = Date.now() + Math.random()
    setToasts((old) => [...old, { id: id, type: type, text: text }])
    setTimeout(() => {
      setToasts((old) => old.filter((item) => item.id !== id))
    }, 3500)
  }

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        className="fixed right-4 top-4 z-50 flex w-80 max-w-[calc(100vw-2rem)] flex-col gap-2"
        role="status"
        aria-live="polite"
      >
        {toasts.map((item) => (
          <Toast key={item.id} type={item.type} text={item.text} />
        ))}
      </div>
    </ToastContext.Provider>
  )
}

export function useToast(): ToastContextValue {
  const value = useContext(ToastContext)
  if (value === null) {
    throw new Error('useToast phải nằm trong ToastProvider')
  }
  return value
}
