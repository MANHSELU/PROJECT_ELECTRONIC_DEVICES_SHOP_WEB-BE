import { createContext, useContext, useState } from 'react'
import type { ReactNode } from 'react'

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

// Màu viền theo loại thông báo (luôn kèm chữ nên không chỉ dựa vào màu)
function getBorderClass(type: ToastType): string {
  if (type === 'success') {
    return 'border-success'
  }
  if (type === 'error') {
    return 'border-danger'
  }
  return 'border-info'
}

function getLabel(type: ToastType): string {
  if (type === 'success') {
    return 'Thành công'
  }
  if (type === 'error') {
    return 'Lỗi'
  }
  return 'Thông báo'
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([])

  // Hiện toast và tự tắt sau 3.5 giây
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
          <div
            key={item.id}
            className={'toast-item rounded border-l-4 bg-white p-3 shadow-lg ' + getBorderClass(item.type)}
          >
            <p className="text-sm font-semibold text-ink">{getLabel(item.type)}</p>
            <p className="text-sm text-muted">{item.text}</p>
          </div>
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
