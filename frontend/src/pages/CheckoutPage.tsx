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
import RadioCard from '../components/RadioCard'
import Skeleton from '../components/Skeleton'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import type { Cart } from '../types/cart'
import type { Address, PublicSettings } from '../types/extras'
import type { PaymentMethod } from '../types/order'
import { getErrorText, useRedirectOn401 } from '../utils/errors'
import { checkAddress, checkName, checkPhone } from '../utils/validation'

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
  const [selectedAddressId, setSelectedAddressId] = useState<number | null>(null)
  const [settings, setSettings] = useState<PublicSettings | null>(null)
  const [voucherInput, setVoucherInput] = useState<string>('')
  const [appliedCode, setAppliedCode] = useState<string>('')
  const [discount, setDiscount] = useState<number>(0)
  const [voucherMessage, setVoucherMessage] = useState<string>('')
  const [voucherError, setVoucherError] = useState<boolean>(false)
  const [submitting, setSubmitting] = useState<boolean>(false)

  useEffect(() => {
    if (user !== null) {
      setReceiverName(user.userName)
      setReceiverPhone(user.phone ?? '')
      setShippingAddress(user.address ?? '')
    }
  }, [user])

  useEffect(() => {
    getCart()
      .then((data) => setCart(data))
      .catch((err) => {
        if (!redirectOn401(err)) {
          setError(getErrorText(err))
        }
      })
  }, [])

  useEffect(() => {
    getPublicSettings()
      .then((data) => setSettings(data))
      .catch((err) => setError(getErrorText(err)))
  }, [])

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

  function handleRemoveVoucher() {
    setAppliedCode('')
    setDiscount(0)
    setVoucherMessage('')
    setVoucherInput('')
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    if (selectedAddressId === null) {
      if (checkName(receiverName, 'Họ tên') !== '' || checkPhone(receiverPhone) !== '' || checkAddress(shippingAddress) !== '') {
        setError('Hãy sửa thông tin nhận hàng đang báo đỏ')
        return
      }
    }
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
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Giỏ hàng trống</h1>
        <Link to="/products" className="mt-4 inline-block text-accent underline">
          Tiếp tục mua sắm
        </Link>
      </div>
    )
  }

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
      <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Thanh toán</h1>
      {error !== '' && <Alert type="error" text={error} />}

      <form onSubmit={handleSubmit} className="grid gap-6 md:grid-cols-2">
        <div className="space-y-4">
          <h2 className="font-display font-bold uppercase tracking-wide text-heading">Thông tin nhận hàng</h2>

          {addresses.length > 0 && (
            <fieldset>
              <legend className="mb-2 text-sm font-semibold text-heading">Địa chỉ đã lưu</legend>
              {addresses.map((address) => (
                <RadioCard
                  key={address.id}
                  name="address"
                  checked={selectedAddressId === address.id}
                  onChange={() => setSelectedAddressId(address.id)}
                >
                  {address.receiverName} - {address.phone} - {address.addressLine}
                  {address.isDefault && <span className="ml-1 text-muted">(Mặc định)</span>}
                </RadioCard>
              ))}
              <RadioCard name="address" checked={selectedAddressId === null} onChange={() => setSelectedAddressId(null)}>
                Nhập địa chỉ mới
              </RadioCard>
            </fieldset>
          )}

          {selectedAddressId === null && (
            <div className="space-y-4">
              <FormField id="receiverName" label="Họ tên người nhận" value={receiverName} required error={receiverName === '' ? '' : checkName(receiverName, 'Họ tên')} onChange={(event) => setReceiverName(event.target.value)} />
              <FormField id="receiverPhone" label="Số điện thoại" value={receiverPhone} required error={receiverPhone === '' ? '' : checkPhone(receiverPhone)} onChange={(event) => setReceiverPhone(event.target.value)} />
              <FormField id="shippingAddress" label="Địa chỉ giao hàng" value={shippingAddress} required maxLength={255} error={shippingAddress === '' ? '' : checkAddress(shippingAddress)} onChange={(event) => setShippingAddress(event.target.value)} />
            </div>
          )}

          <fieldset>
            <legend className="mb-2 font-display font-bold uppercase tracking-wide text-heading">Phương thức thanh toán</legend>
            <RadioCard name="payment" checked={paymentMethod === 'COD'} onChange={() => setPaymentMethod('COD')}>
              Thanh toán khi nhận hàng (COD)
            </RadioCard>
            <RadioCard name="payment" checked={paymentMethod === 'BANK_TRANSFER'} onChange={() => setPaymentMethod('BANK_TRANSFER')}>
              Chuyển khoản ngân hàng (VietQR)
            </RadioCard>
            <RadioCard name="payment" checked={paymentMethod === 'VNPAY'} onChange={() => setPaymentMethod('VNPAY')}>
              Thanh toán qua VNPay
            </RadioCard>
          </fieldset>
        </div>

        <div className="notch space-y-3 self-start border border-line bg-card p-4 md:sticky md:top-20">
          <h2 className="font-display font-bold uppercase tracking-wide text-heading">Đơn hàng</h2>
          <ul className="space-y-1 text-sm text-ink">
            {cart.items.map((item) => (
              <li key={item.cartItemId} className="flex justify-between gap-2">
                <span>
                  {item.name} <span className="font-mono text-muted">x{item.quantity}</span>
                </span>
                <Price value={item.lineTotal} />
              </li>
            ))}
          </ul>
          <div className="flex justify-between border-t border-line pt-2 text-sm text-ink">
            <span>Tạm tính</span>
            <Price value={cart.totalPrice} />
          </div>
          <div>
            <label htmlFor="voucher" className="mb-1 block text-sm font-semibold text-heading">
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
            <div className="flex justify-between text-sm text-success">
              <span>Giảm giá ({appliedCode})</span>
              <span>
                - <Price value={discount} />
              </span>
            </div>
          )}
          <div className="flex justify-between text-sm text-ink">
            <span>Phí vận chuyển (dự kiến)</span>
            <Price value={shippingFee} />
          </div>
          <div className="flex justify-between border-t border-line pt-2 text-lg font-bold text-heading">
            <span>Tổng cộng</span>
            <Price value={total} className="text-gradient text-xl" />
          </div>
          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Đang đặt hàng...' : 'Đặt hàng'}
          </Button>
        </div>
      </form>
    </div>
  )
}
