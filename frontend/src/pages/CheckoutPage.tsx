import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getCart } from '../api/cart'
import { createOrder, getVnpayUrl } from '../api/orders'
import Alert from '../components/Alert'
import Button from '../components/Button'
import FormField from '../components/FormField'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import type { Cart } from '../types/cart'
import type { PaymentMethod } from '../types/order'
import { getErrorText, useRedirectOn401 } from '../utils/errors'

// Phí ship dự kiến, khớp cấu hình mặc định của backend (backend tính phí thật)
const SHIPPING_FEE = 30000
const FREE_SHIP_THRESHOLD = 500000

export default function CheckoutPage() {
  const { user } = useAuth()
  const { refreshCart } = useCart()
  const navigate = useNavigate()
  const redirectOn401 = useRedirectOn401()

  const [cart, setCart] = useState<Cart | null>(null)
  const [receiverName, setReceiverName] = useState<string>('')
  const [receiverPhone, setReceiverPhone] = useState<string>('')
  const [shippingAddress, setShippingAddress] = useState<string>('')
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('COD')
  const [error, setError] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)

  // Điền sẵn thông tin người nhận từ hồ sơ
  useEffect(() => {
    if (user !== null) {
      setReceiverName(user.userName)
      setReceiverPhone(user.phone ?? '')
      setShippingAddress(user.address ?? '')
    }
  }, [user])

  // Tải giỏ hàng để hiển thị tóm tắt
  useEffect(() => {
    getCart()
      .then((data) => setCart(data))
      .catch((err) => {
        if (!redirectOn401(err)) {
          setError(getErrorText(err))
        }
      })
  }, [])

  // Đặt hàng, VNPay thì chuyển sang cổng thanh toán
  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const order = await createOrder({
        receiverName: receiverName,
        receiverPhone: receiverPhone,
        shippingAddress: shippingAddress,
        paymentMethod: paymentMethod,
      })
      await refreshCart()
      if (paymentMethod === 'VNPAY') {
        const data = await getVnpayUrl(order.orderId)
        window.location.href = data.paymentUrl
        return
      }
      navigate('/orders/' + order.orderId + '?created=1')
    } catch (err) {
      if (!redirectOn401(err)) {
        setError(getErrorText(err))
      }
      setSubmitting(false)
    }
  }

  if (cart === null) {
    return (
      <div className="mx-auto max-w-4xl space-y-3 px-4 py-8">
        {error !== '' && <Alert type="error" text={error} />}
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-40" />
      </div>
    )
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

  let shippingFee = SHIPPING_FEE
  if (cart.totalPrice >= FREE_SHIP_THRESHOLD) {
    shippingFee = 0
  }
  const total = cart.totalPrice + shippingFee

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold text-heading">Thanh toán</h1>
      {error !== '' && <Alert type="error" text={error} />}

      <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-bold text-heading">Thông tin nhận hàng</h2>
          <FormField id="receiverName" label="Họ tên người nhận" value={receiverName} required onChange={(event) => setReceiverName(event.target.value)} />
          <FormField id="receiverPhone" label="Số điện thoại" value={receiverPhone} required onChange={(event) => setReceiverPhone(event.target.value)} />
          <FormField id="shippingAddress" label="Địa chỉ giao hàng" value={shippingAddress} required onChange={(event) => setShippingAddress(event.target.value)} />

          <fieldset>
            <legend className="mb-2 font-bold text-heading">Phương thức thanh toán</legend>
            <label className="flex items-center gap-2 py-1">
              <input type="radio" name="payment" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')} />
              Thanh toán khi nhận hàng (COD)
            </label>
            <label className="flex items-center gap-2 py-1">
              <input type="radio" name="payment" checked={paymentMethod === 'BANK_TRANSFER'} onChange={() => setPaymentMethod('BANK_TRANSFER')} />
              Chuyển khoản ngân hàng (VietQR)
            </label>
            <label className="flex items-center gap-2 py-1">
              <input type="radio" name="payment" checked={paymentMethod === 'VNPAY'} onChange={() => setPaymentMethod('VNPAY')} />
              Thanh toán qua VNPay
            </label>
          </fieldset>
        </div>

        <div className="space-y-3 self-start rounded-lg border border-line bg-card p-4">
          <h2 className="font-bold text-heading">Đơn hàng</h2>
          <ul className="space-y-1 text-sm">
            {cart.items.map((item) => (
              <li key={item.cartItemId} className="flex justify-between gap-2">
                <span>
                  {item.name} <span className="font-mono text-muted">x{item.quantity}</span>
                </span>
                <Price value={item.lineTotal} />
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line pt-2 text-sm">
            <span>Tạm tính</span>
            <Price value={cart.totalPrice} />
          </div>
          <div className="flex justify-between text-sm">
            <span>Phí vận chuyển (dự kiến)</span>
            <Price value={shippingFee} />
          </div>
          <div className="flex justify-between text-lg font-bold">
            <span>Tổng cộng</span>
            <Price value={total} className="text-heading" />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Đang đặt hàng...' : 'Đặt hàng'}
          </Button>
        </div>
      </form>
    </div>
  )
}
