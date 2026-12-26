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
  buyNow?: boolean
}

type ButtonState = 'idle' | 'loading' | 'done'

export default function AddToCartButton({ productId, quantity, disabled, buyNow = false }: AddToCartButtonProps) {
  const { user } = useAuth()
  const { count, refreshCart } = useCart()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const [state, setState] = useState<ButtonState>('idle')

  async function handleClick() {
    if (user === null) {
      navigate('/common/login')
      return
    }
    setState('loading')
    const cartWasEmpty = count === 0
    try {
      await addCartItem(productId, quantity)
      await refreshCart()
      if (buyNow) {
        navigate(cartWasEmpty ? '/checkout' : '/cart')
        return
      }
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
  if (buyNow) {
    label = state === 'loading' ? 'Đang xử lý...' : 'Mua ngay'
  }

  return (
    <Button type="button" variant={buyNow ? 'primary' : 'secondary'} disabled={disabled || state === 'loading'} onClick={handleClick}>
      {state === 'done' && (
        <span className="check-pop mr-1 inline-block" aria-hidden="true">
          &#10003;
        </span>
      )}
      {label}
    </Button>
  )
}
