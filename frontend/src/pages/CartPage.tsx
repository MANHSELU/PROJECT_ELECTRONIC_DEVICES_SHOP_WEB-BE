import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { clearCart, getCart, removeCartItem, updateCartItem } from '../api/cart'
import Alert from '../components/Alert'
import Button from '../components/Button'
import ButtonLink from '../components/ButtonLink'
import ConfirmDialog from '../components/ConfirmDialog'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import { useCart } from '../context/CartContext'
import { useToast } from '../context/ToastContext'
import type { Cart, CartItem } from '../types/cart'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { formatPrice } from '../utils/formatPrice'
import { findNextTier } from '../utils/priceTiers'

export default function CartPage() {
  const { refreshCart } = useCart()
  const { showToast } = useToast()
  const redirectOn401 = useRedirectOn401()
  const [cart, setCart] = useState<Cart | null>(null)
  const [error, setError] = useState<string>('')
  const [confirmClear, setConfirmClear] = useState<boolean>(false)
  const [clearing, setClearing] = useState<boolean>(false)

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
    setClearing(true)
    try {
      await clearCart()
      await loadCart()
      showToast('info', 'Đã xóa toàn bộ giỏ hàng')
    } catch (err) {
      if (!redirectOn401(err)) {
        showToast('error', getErrorText(err))
      }
    }
    setClearing(false)
    setConfirmClear(false)
  }

  function closeConfirm() {
    setConfirmClear(false)
  }

  function getMinQty(item: CartItem): number {
    if (item.minOrderQty > 1) {
      return item.minOrderQty
    }
    return 1
  }

  function nextTierHint(item: CartItem) {
    const tiers = item.priceTiers ?? []
    const next = findNextTier(tiers, item.quantity)
    if (next === null) {
      return null
    }
    return (
      <p className="text-xs text-brand-2">
        Mua từ {next.minQty} để được giá {formatPrice(next.unitPrice)}
      </p>
    )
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

  let hasUnavailable = false
  for (const item of cart.items) {
    if (!item.available) {
      hasUnavailable = true
    }
  }

  if (cart.items.length === 0) {
    return (
      <div className="mx-auto max-w-4xl px-4 py-16 text-center">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Giỏ hàng trống</h1>
        <Link to="/products" className="mt-4 inline-block text-accent underline">
          Tiếp tục mua sắm
        </Link>
      </div>
    )
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Giỏ hàng ({cart.totalItems})</h1>
      {hasUnavailable && (
        <Alert type="error" text="Có sản phẩm không còn khả dụng. Hãy xóa chúng trước khi thanh toán." />
      )}

      <ul className="space-y-3">
        {cart.items.map((item) => (
          <li key={item.cartItemId} className="row-glow notch flex flex-wrap items-center gap-4 border border-line bg-card p-3">
            <div className="notch-sm h-16 w-16 overflow-hidden bg-soft">
              {item.thumbnail && <img src={item.thumbnail} alt="" className="h-full w-full object-cover" />}
            </div>
            <div className="min-w-[160px] flex-1">
              <Link to={'/products/' + item.productId} className="font-semibold text-heading hover:text-accent">
                {item.name}
              </Link>
              <p>
                <Price value={item.unitPrice} className="text-sm text-muted" />
                {item.minOrderQty > 1 && <span className="ml-2 text-xs text-muted">(mua tối thiểu {item.minOrderQty})</span>}
              </p>
              {nextTierHint(item)}
              {!item.available && (
                <p className="text-sm font-semibold text-danger">Không còn khả dụng (tồn kho {item.stockQuantity})</p>
              )}
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                aria-label="Giảm số lượng"
                disabled={item.quantity <= getMinQty(item)}
                onClick={() => handleChangeQuantity(item.cartItemId, item.quantity - 1)}
              >
                -
              </Button>
              <span className="w-8 text-center font-mono text-heading">{item.quantity}</span>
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
        <Button type="button" onClick={() => setConfirmClear(true)}>
          Xóa toàn bộ giỏ
        </Button>
        <div className="notch-sm border border-line bg-card p-4 text-right">
          <p className="text-sm text-muted">Tạm tính (chưa gồm phí vận chuyển)</p>
          <Price value={cart.totalPrice} className="text-gradient text-3xl" />
        </div>
      </div>

      <div className="mt-6 text-right">
        {hasUnavailable ? (
          <Button type="button" variant="primary" disabled>
            Tiến hành thanh toán
          </Button>
        ) : (
          <ButtonLink to="/checkout" variant="primary" className="px-6 py-3">
            Tiến hành thanh toán
          </ButtonLink>
        )}
      </div>

      {confirmClear && (
        <ConfirmDialog
          title="Xóa toàn bộ giỏ hàng"
          message={'Bỏ hết ' + cart.totalItems + ' sản phẩm trong giỏ? Bạn sẽ phải chọn lại từ đầu.'}
          confirmLabel="Xóa hết"
          cancelLabel="Giữ lại"
          busy={clearing}
          onConfirm={handleClear}
          onCancel={closeConfirm}
        />
      )}
    </div>
  )
}
