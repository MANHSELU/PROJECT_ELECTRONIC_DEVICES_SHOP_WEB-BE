import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { getAddresses } from '../api/addresses'
import { getCart } from '../api/cart'
import { createOrder, getVnpayUrl } from '../api/orders'
import { getPublicSettings } from '../api/settings'
import { validateVoucher } from '../api/vouchers'
import Alert from '../components/Alert'
import Button from '../components/Button'
import FormField from '../components/FormField'
import Price from '../components/Price'
import Skeleton from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import type { Cart } from '../types/cart'
import type { Address, PublicSettings } from '../types/extras'
import type { PaymentMethod } from '../types/order'
import { getErrorText, useRedirectOn401 } from '../utils/errors'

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
  const [addresses, setAddresses] = useState<Address[]>([])
  // null nghĩa là nhập địa chỉ mới bằng tay
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [voucherInput, setVoucherInput] = useState<string>('')
  const [appliedCode, setAppliedCode] = useState<string>('')
  const [discount, setDiscount] = useState<number>(0)
  const [voucherMessage, setVoucherMessage] = useState<string>('')
  const [voucherError, setVoucherError] = useState<boolean>(false)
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

  // Tải phí ship và ngưỡng miễn phí từ cài đặt cửa hàng
  useEffect(() => {
    getPublicSettings()
      .then((data) => setSettings(data))
      .catch((err) => setError(getErrorText(err)))
  }, [])

  // Tải sổ địa chỉ, chọn sẵn địa chỉ mặc định
  useEffect(() => {
    getAddresses()
      .then((data) => {
        setAddresses(data)
        for (let i = 0; i < data.length; i++) {
          if (data[i].isDefault) {
            setSelectedAddressId(data[i].id)
          }
        }
      })
      .catch(() => setAddresses([]))
  }, [])

  // Kiểm tra lại mã giảm giá mỗi khi tạm tính thay đổi
  const subtotal = cart === null ? 0 : cart.totalPrice
  useEffect(() => {
    if (appliedCode === '') {
      return
    }
    validateVoucher(appliedCode, subtotal)
      .then((result) => {
        if (result.valid) {
          setDiscount(result.discountAmount)
        } else {
          setAppliedCode('')
          setDiscount(0)
          setVoucherError(true)
          setVoucherMessage(result.message)
        }
      })
      .catch((err) => setVoucherMessage(getErrorText(err)))
  }, [subtotal])

  // Bấm "Áp dụng": gọi validate rồi hiện giảm giá
  async function handleApplyVoucher() {
    const code = voucherInput.trim().toUpperCase()
    if (code === '') {
      return
    }
    setVoucherMessage('')
    try {
      const result = await validateVoucher(code, subtotal)
      if (result.valid) {
        setAppliedCode(code)
        setDiscount(result.discountAmount)
        setVoucherError(false)
        setVoucherMessage('Đã áp dụng mã ' + code)
      } else {
        setAppliedCode('')
        setDiscount(0)
        setVoucherError(true)
        setVoucherMessage(result.message)
      }
    } catch (err) {
      if (!redirectOn401(err)) {
        setVoucherError(true)
        setVoucherMessage(getErrorText(err))
      }
    }
  }

  // Bỏ mã giảm giá
  function handleRemoveVoucher() {
    setAppliedCode('')
    setDiscount(0)
    setVoucherMessage('')
    setVoucherInput('')
  }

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
        voucherCode: appliedCode === '' ? undefined : appliedCode,
        addressId: selectedAddressId === null ? undefined : selectedAddressId,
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

  // Phí ship lấy từ cài đặt; miễn phí khi tạm tính đạt ngưỡng
  let shippingFee = 0
  if (settings !== null) {
    shippingFee = settings.shippingFee
    if (cart.totalPrice >= settings.freeShipThreshold) {
      shippingFee = 0
    }
  }
  const total = cart.totalPrice - discount + shippingFee

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-4 text-2xl font-bold text-heading">Thanh toán</h1>
      {error !== '' && <Alert type="error" text={error} />}

      <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-bold text-heading">Thông tin nhận hàng</h2>

          {addresses.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold">Địa chỉ đã lưu</legend>
              {addresses.map((address) => (
                <label key={address.id} className="flex items-start gap-2 py-1 text-sm">
                  <input type="radio" name="address" checked={selectedAddressId === address.id} onChange={() => setSelectedAddressId(address.id)} />
                  <span>
                    {address.receiverName} - {address.phone} - {address.addressLine}
                    {address.isDefault && <span className="ml-1 text-muted">(Mặc định)</span>}
                  </span>
                </label>
              ))}
              <label className="flex items-center gap-2 py-1 text-sm">
                <input type="radio" name="address" checked={selectedAddressId === null} onChange={() => setSelectedAddressId(null)} />
                Nhập địa chỉ mới
              </label>
            </fieldset>
          )}

          {selectedAddressId === null && (
            <div className="space-y-4">
              <FormField id="receiverName" label="Họ tên người nhận" value={receiverName} required onChange={(event) => setReceiverName(event.target.value)} />
              <FormField id="receiverPhone" label="Số điện thoại" value={receiverPhone} required onChange={(event) => setReceiverPhone(event.target.value)} />
              <FormField id="shippingAddress" label="Địa chỉ giao hàng" value={shippingAddress} required onChange={(event) => setShippingAddress(event.target.value)} />
            </div>
          )}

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
          <div>
            <label htmlFor="voucher" className="mb-1 block text-sm font-semibold">
              Mã giảm giá
            </label>
            <div className="flex items-center gap-2">
              <input id="voucher" className="input-field min-w-0 flex-1" value={voucherInput} disabled={appliedCode !== ''} onChange={(event) => setVoucherInput(event.target.value)} />
              {appliedCode === '' ? (
                <Button type="button" className="shrink-0 whitespace-nowrap" onClick={handleApplyVoucher}>
                  Áp dụng
                </Button>
              ) : (
                <Button type="button" className="shrink-0 whitespace-nowrap" onClick={handleRemoveVoucher}>
                  Bỏ mã
                </Button>
              )}
            </div>
            {voucherMessage !== '' && (
              <p role="status" className={'mt-1 text-sm ' + (voucherError ? 'text-danger' : 'text-success')}>
                {voucherMessage}
              </p>
            )}
          </div>
          {discount > 0 && (
            <div className="flex justify-between text-sm">
              <span>Giảm giá ({appliedCode})</span>
              <span>
                - <Price value={discount} />
              </span>
            </div>
          )}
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
