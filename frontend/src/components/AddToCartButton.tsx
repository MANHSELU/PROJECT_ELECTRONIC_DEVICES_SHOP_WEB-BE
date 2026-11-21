import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { addCartItem } from '../api/cart'
import { ApiError } from '../api/client'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import { getErrorText } from '../utils/errors'
import Button from './Button'

interface AddToCartButtonProps {
  productId: number
  quantity: number
  disabled: boolean
}

type ButtonState = 'idle' | 'loading' | 'done'

// Nút thêm vào giỏ: hiệu ứng dấu tích chỉ chạy SAU khi API trả thành công
export default function AddToCartButton({ productId, quantity, disabled }: AddToCartButtonProps) {
  const { user } = useAuth()
  const { refreshCart } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [state, setState] = useState<ButtonState>('idle')

  async function handleClick() {
    // Chưa đăng nhập thì chuyển sang trang đăng nhập
    if (user === null) {
      navigate('/common/login')
      return
    }
    setState('loading')
    try {
      await addCartItem(productId, quantity)
      await refreshCart()
      setState('done')
      showToast('success', 'Đã thêm vào giỏ hàng')
      setTimeout(() => setState('idle'), 1500)
    } catch (error) {
      setState('idle')
      if (error instanceof ApiError && error.status === 401) {
        navigate('/common/login')
        return
      }
      showToast('error', getErrorText(error))
    }
  }

  let label = 'Thêm vào giỏ'
  if (state === 'loading') {
    label = 'Đang thêm...'
  }
  if (state === 'done') {
    label = 'Đã thêm'
  }

  return (
    <Button type="button" variant="primary" disabled={disabled || state === 'loading'} onClick={handleClick}>
      {state === 'done' && (
        <span className="check-pop mr-1 inline-block" aria-hidden="true">
          &#10003;
        </span>
      )}
      {label}
    </Button>
  )
}
