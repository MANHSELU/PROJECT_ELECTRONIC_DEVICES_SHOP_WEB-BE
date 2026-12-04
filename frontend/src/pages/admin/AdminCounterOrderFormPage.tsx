import { useEffect, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { createCounterOrder } from '../../api/counterOrders'
import { getQuote, getQuoteStatusLabel } from '../../api/quotes'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FieldError from '../../components/FieldError'
import FormField from '../../components/FormField'
import CounterOrderLines from '../../components/admin/CounterOrderLines'
import { useToast } from '../../context/ToastContext'
import type { CounterFormLine, CounterOrderRequest, CounterPaymentMethod, DepositMethod } from '../../types/counterOrder'
import { readReceiptMethod } from '../../utils/cashLabels'
import type { Quote } from '../../types/quote'
import { getCounterOrderErrorText } from '../../utils/counterOrderErrors'
import { getCounterSubtotal, toNumber } from '../../utils/counterLines'
import { getErrorText } from '../../utils/errors'
import { formatPrice } from '../../utils/formatPrice'
import { checkMoney, checkPhone, checkRequiredText, checkText, MAX_MONEY, MAX_NOTE, MAX_SHIPPING_FEE } from '../../utils/validation'

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

function quoteToLines(quote: Quote): CounterFormLine[] {
  const result: CounterFormLine[] = []
  for (let i = 0; i < quote.lines.length; i++) {
    const line = quote.lines[i]
    let lineType: 'STOCK' | 'CUSTOM' = 'CUSTOM'
    if (line.lineType === 'STOCK' && line.productId !== null) {
      lineType = 'STOCK'
    }
    result.push({
      key: i + 1,
      lineType: lineType,
      productId: line.productId,
      sku: textOrEmpty(line.sku),
      name: line.name,
      spec: textOrEmpty(line.spec),
      quantity: String(line.quantity),
      unitPrice: String(line.unitPrice),
      stockQuantity: line.stockQuantity,
      imageUrl: line.imageUrl,
    })
  }
  return result
}

export default function AdminCounterOrderFormPage() {
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { showToast } = useToast()

  const quoteIdText = searchParams.get('quoteId')
  let quoteId: number | null = null
  if (quoteIdText !== null && quoteIdText !== '' && !isNaN(Number(quoteIdText))) {
    quoteId = Number(quoteIdText)
  }
  const [quote, setQuote] = useState<Quote | null>(null)
  const [lines, setLines] = useState<CounterFormLine[]>([])
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [shippingFee, setShippingFee] = useState<string>('0')
  const [depositAmount, setDepositAmount] = useState<string>('0')
  const [depositMethod, setDepositMethod] = useState<DepositMethod>('CASH')
  const [needsAssembly, setNeedsAssembly] = useState<boolean>(false)
  const [paymentMethod, setPaymentMethod] = useState<CounterPaymentMethod>('CASH')
  const [pickupAtStore, setPickupAtStore] = useState<boolean>(true)
  const [shippingAddress, setShippingAddress] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  useEffect(() => {
    async function loadQuote() {
      if (quoteId === null) {
        return
      }
      setLoading(true)
      try {
        const data = await getQuote(quoteId)
        setQuote(data)
        setLines(quoteToLines(data))
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadQuote()
  }, [quoteId])

  function changePickup(pickup: boolean) {
    setPickupAtStore(pickup)
    if (pickup) {
      setShippingFee('0')
      if (paymentMethod === 'COD') {
        setPaymentMethod('CASH')
      }
    } else if (paymentMethod === 'CASH') {
      setPaymentMethod('COD')
    }
  }

  async function handleSubmit() {
    if (quote === null) {
      return
    }
    setShowErrors(true)
    if (shippingError !== '' || depositError !== '' || addressError() !== '' || noteError !== '') {
      setError('Hãy sửa các ô đang báo đỏ rồi lên đơn lại')
      return
    }
    setError('')
    let address = ''
    if (!pickupAtStore) {
      address = shippingAddress.trim()
    }
    const data: CounterOrderRequest = {
      quoteId: quote.id,
      shippingFee: toNumber(shippingFee),
      depositAmount: toNumber(depositAmount),
      depositMethod: depositMethod,
      needsAssembly: needsAssembly,
      paymentMethod: paymentMethod,
      pickupAtStore: pickupAtStore,
      shippingAddress: address,
      note: note.trim(),
    }
    setBusy(true)
    try {
      const order = await createCounterOrder(data)
      showToast('success', 'Đã lên đơn ' + order.orderCode)
      navigate('/admin/orders/' + order.orderId)
    } catch (err) {
      setError(getCounterOrderErrorText(err))
      setBusy(false)
    }
  }

  const subtotal = getCounterSubtotal(lines)
  const total = subtotal + toNumber(shippingFee)
  const remaining = total - toNumber(depositAmount)

  const shippingError = checkMoney(shippingFee, 'Phí ship', MAX_SHIPPING_FEE)
  let depositError = checkMoney(depositAmount, 'Tiền cọc', MAX_MONEY)
  if (depositError === '' && remaining < 0) {
    depositError = 'Tiền cọc không được lớn hơn tổng đơn'
  }
  const noteError = checkText(note, 'Ghi chú', MAX_NOTE)

  function addressError(): string {
    if (pickupAtStore) {
      return ''
    }
    return checkRequiredText(shippingAddress, 'Địa chỉ giao hàng', 10, 255)
  }

  let shownAddressError = ''
  if (showErrors || shippingAddress !== '') {
    shownAddressError = addressError()
  }

  let quoteWarning = ''
  if (quote !== null) {
    if (quote.status === 'ORDERED' || quote.status === 'CANCELLED' || quote.status === 'EXPIRED' || quote.expired) {
      quoteWarning = 'Báo giá đang ở trạng thái "' + getQuoteStatusLabel(quote.status) + '"' + (quote.expired ? ' (đã hết hạn)' : '') + ', hệ thống sẽ không cho lên đơn từ báo giá này.'
    }
  }

  let phoneProblem = ''
  if (quote !== null) {
    phoneProblem = checkPhone(textOrEmpty(quote.customerPhone))
  }
  const canSubmit = quote !== null && quoteWarning === '' && phoneProblem === ''

  if (quoteId === null) {
    return <Navigate to="/admin/quotes/new" replace />
  }

  if (loading) {
    return <p className="text-muted">Đang tải báo giá...</p>
  }

  return (
    <div>
      <div className="mb-4">
        <Link to={'/admin/quotes/' + quoteId} className="text-sm text-brand hover:underline">
          ← Về báo giá
        </Link>
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Lên đơn từ báo giá</h1>
        {quote !== null && (
          <p className="mt-1 text-sm text-muted">
            Từ báo giá{' '}
            <Link to={'/admin/quotes/' + quote.id} className="font-mono text-brand hover:underline">
              {quote.quoteCode}
            </Link>
          </p>
        )}
      </div>

      {error !== '' && <Alert type="error" text={error} />}
      {quoteWarning !== '' && (
        <p role="status" className="notch-sm mb-4 border border-warning bg-soft p-3 text-sm text-warning">
          {quoteWarning}
        </p>
      )}

      {quote !== null && (
        <section className="notch mb-4 border border-line bg-card p-4">
          <h2 className="mb-2 font-display font-semibold uppercase tracking-wide text-heading">Khách hàng</h2>
          <p className="text-sm">
            <span className="font-semibold text-heading">{quote.customerName}</span>
            <span className="ml-3 font-mono text-muted">{textOrEmpty(quote.customerPhone)}</span>
            {quote.customerId !== null && (
              <span className="notch-sm ml-3 inline-block border border-success bg-soft px-2 py-0.5 font-display text-xs font-semibold text-success">Có tài khoản</span>
            )}
          </p>
          <FieldError text={phoneProblem === '' ? '' : phoneProblem + '. Hãy sửa ở báo giá.'} />
        </section>
      )}

      <div className="notch mb-4 overflow-x-auto border border-line bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3">
          <h2 className="font-display font-semibold uppercase tracking-wide text-heading">Hàng trong đơn</h2>
          <Link to={'/admin/quotes/' + quoteId} className="text-sm text-brand hover:underline">
            Muốn đổi hàng, số lượng hoặc khách thì sửa báo giá
          </Link>
        </div>
        <CounterOrderLines lines={lines} />
      </div>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Giao nhận và thanh toán</h2>
          <div className="space-y-4">
            <div>
              <label htmlFor="counter-payment" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Phương thức thanh toán
              </label>
              <select
                id="counter-payment"
                className="input-field"
                value={paymentMethod}
                onChange={(event) => setPaymentMethod(event.target.value as CounterPaymentMethod)}
              >
                {pickupAtStore && <option value="CASH">Tiền mặt tại cửa hàng</option>}
                {!pickupAtStore && <option value="COD">Thu tiền khi giao (COD)</option>}
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={needsAssembly} onChange={(event) => setNeedsAssembly(event.target.checked)} />
              Cần lắp ráp (chuyển cho kỹ thuật viên)
            </label>
            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={pickupAtStore} onChange={(event) => changePickup(event.target.checked)} />
              Khách nhận tại cửa hàng
            </label>
            {!pickupAtStore && (
              <div>
                <label htmlFor="counter-address" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                  Địa chỉ giao hàng *
                </label>
                <textarea
                  id="counter-address"
                  rows={2}
                  className="input-field"
                  value={shippingAddress}
                  maxLength={255}
                  onChange={(event) => setShippingAddress(event.target.value)}
                />
                <FieldError text={shownAddressError} />
              </div>
            )}
            <div>
              <label htmlFor="counter-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Ghi chú
              </label>
              <textarea id="counter-note" rows={2} className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
            </div>
          </div>
        </section>

        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Tiền</h2>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField
              id="counter-shipping-fee"
              label="Phí ship"
              type="number"
              min="0"
              value={shippingFee}
              disabled={pickupAtStore}
              error={shippingError}
              onChange={(event) => setShippingFee(event.target.value)}
            />
            <FormField
              id="counter-deposit"
              label="Tiền cọc"
              type="number"
              min="0"
              value={depositAmount}
              error={depositError}
              onChange={(event) => setDepositAmount(event.target.value)}
            />
            <div>
              <label htmlFor="counter-deposit-method" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Hình thức cọc
              </label>
              <select
                id="counter-deposit-method"
                className="input-field"
                value={depositMethod}
                onChange={(event) => setDepositMethod(readReceiptMethod(event.target.value))}
              >
                <option value="CASH">Tiền mặt (cần mở ca)</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </div>
          </div>
          <dl className="mt-4 space-y-1 text-sm">
            <div className="flex justify-between">
              <dt className="text-muted">Tiền hàng</dt>
              <dd className="font-mono">{formatPrice(subtotal)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Phí ship</dt>
              <dd className="font-mono">{formatPrice(toNumber(shippingFee))}</dd>
            </div>
            <div className="flex justify-between border-t border-line pt-1 font-display text-lg font-bold text-heading">
              <dt>Tổng cộng</dt>
              <dd className="font-mono text-brand">{formatPrice(total)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted">Đã cọc</dt>
              <dd className="font-mono">{formatPrice(toNumber(depositAmount))}</dd>
            </div>
            <div className="flex justify-between font-semibold">
              <dt className="text-heading">Còn lại</dt>
              <dd className={remaining < 0 ? 'font-mono text-danger' : 'font-mono text-heading'}>{formatPrice(remaining)}</dd>
            </div>
          </dl>
        </section>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="primary" onClick={handleSubmit} disabled={busy || !canSubmit}>
          {busy ? 'Đang lưu...' : 'Lên đơn'}
        </Button>
        <Link to={'/admin/quotes/' + quoteId} className="btn btn-secondary">
          Hủy bỏ
        </Link>
      </div>
    </div>
  )
}
