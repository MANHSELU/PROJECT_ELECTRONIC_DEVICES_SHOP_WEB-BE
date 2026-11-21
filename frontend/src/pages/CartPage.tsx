import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { clearCart, getCart, removeCartItem, updateCartItem } from '../api/cart'
import Alert from '../components/Alert'
import Button from '../components/Button'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type { Cart } from '../types/cart'
import { getErrorText, useRedirectOn401 } from '../utils/errors'

export default function CartPage() {
  const { refreshCart } = useCart()
  const { showToast } = useToast()
  const redirectOn401 = useRedirectOn401()
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState<string>('')

  // Tải giỏ hàng và cập nhật số trên header
  async function loadCart() {
    try {
      const data = await getCart()
      setCart(data)
      await refreshCart()
    } catch (err) {
      if (!redirectOn401(err)) {
        setError(getErrorText(err))
      }
    }
  }

  useEffect(() => {
    loadCart()
  }, [])

  // Đổi số lượng một dòng
  async function handleChangeQuantity(cartItemId: number, quantity: number) {
    try {
      await updateCartItem(cartItemId, quantity)
      await loadCart()
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
  }

  async function handleRemove(cartItemId: number) {
    try {
      await removeCartItem(cartItemId)
      showToast('info', 'Đã xóa sản phẩm khỏi giỏ')
      await loadCart()
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
  }

  async function handleClear() {
    try {
      await clearCart()
      await loadCart()
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
  }

  if (cart === null) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 px-4 py-8">
        {error !== '' && <Alert type="error" text={error} />}
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
    )
  }

  // Có sản phẩm hết hàng/ngừng bán thì không cho thanh toán
  let hasUnavailable = false
  for (const item of cart.items) {
    if (!item.available) {
      hasUnavailable = true
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="text-2xl font-bold text-heading">Giỏ hàng trống</h1>
        <Link to="/products" className="mt-4 inline-block text-info underline">
          Tiếp tục mua sắm
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold text-heading">Giỏ hàng ({cart.totalItems})</h1>
      {hasUnavailable && (
        <Alert type="error" text="Có sản phẩm không còn khả dụng. Hãy xóa chúng trước khi thanh toán." />
      )}

      <ul className="space-y-3">
        {cart.items.map((item) => (
          <li key={item.cartItemId} className="flex flex-wrap items-center gap-4 rounded-lg border border-line bg-card p-3">
            <div className="h-16 w-16 overflow-hidden rounded bg-soft">
              {item.thumbnail && <img src={item.thumbnail} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-[160px] flex-1">
              <Link to={'/products/' + item.productId} className="font-semibold hover:underline">
                {item.name}
              </Link>
              <p>
                <Price value={item.unitPrice} className="text-sm text-muted" />
              </p>
              {!item.available && (
                <p className="text-sm font-semibold text-danger">Không còn khả dụng (tồn kho {item.stockQuantity})</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                aria-label="Giảm số lượng"
                disabled={item.quantity <= 1}
                onClick={() => handleChangeQuantity(item.cartItemId, item.quantity - 1)}
              >
                -
              </Button>
              <span className="w-8 text-center font-mono">{item.quantity}</span>
              <Button
                type="button"
                aria-label="Tăng số lượng"
                disabled={item.quantity >= item.stockQuantity}
                onClick={() => handleChangeQuantity(item.cartItemId, item.quantity + 1)}
              >
                +
              </Button>
            </div>
            <Price value={item.lineTotal} className="w-32 text-right text-heading" />
            <Button type="button" onClick={() => handleRemove(item.cartItemId)}>
              Xóa
            </Button>
          </li>
        ))}
      </ul>

      <div className="mt-6 flex flex-wrap items-center justify-between gap-4">
        <Button type="button" onClick={handleClear}>
          Xóa toàn bộ giỏ
        </Button>
        <div className="text-right">
          <p className="text-sm text-muted">Tạm tính (chưa gồm phí vận chuyển)</p>
          <Price value={cart.totalPrice} className="text-2xl text-heading" />
        </div>
      </div>

      <div className="mt-6 text-right">
        {hasUnavailable ? (
          <Button type="button" variant="primary" disabled>
            Tiến hành thanh toán
          </Button>
        ) : (
          <Link
            to="/checkout"
            className="inline-block rounded bg-accent px-6 py-3 font-semibold text-on-fill transition-colors duration-150 hover:bg-accent-hover"
          >
            Tiến hành thanh toán
          </Link>
        )}
      </div>
    </div>
  )
}
