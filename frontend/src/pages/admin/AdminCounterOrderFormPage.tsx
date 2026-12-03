import { useEffect, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { createCounterOrder } from '../../api/counterOrders'
import { getPcBuild } from '../../api/pcBuilder'
import { getQuote, getQuoteStatusLabel } from '../../api/quotes'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import CounterLinesEditor from '../../components/admin/CounterLinesEditor'
import CustomerSuggestField from '../../components/admin/CustomerSuggestField'
import ProductPicker from '../../components/admin/ProductPicker'
import { useToast } from '../../context/ToastContext'
import { useCustomerPrefill } from '../../hooks/useCustomerPrefill'
import type { AdminProductItem } from '../../types/admin'
import type { CounterFormLine, CounterOrderLineRequest, CounterOrderRequest, CounterPaymentMethod, CustomerLookup, DepositMethod } from '../../types/counterOrder'
import { readReceiptMethod } from '../../utils/cashLabels'
import type { Quote } from '../../types/quote'
import { getCounterOrderErrorText } from '../../utils/counterOrderErrors'
import { getCounterSubtotal, toNumber } from '../../utils/counterLines'
import { getErrorText } from '../../utils/errors'
import { formatPrice } from '../../utils/formatPrice'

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
  const buildIdText = searchParams.get('buildId')
  let buildId: number | null = null
  if (buildIdText !== null && buildIdText !== '' && !isNaN(Number(buildIdText))) {
    buildId = Number(buildIdText)
  }

  const [quote, setQuote] = useState<Quote | null>(null)
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [customerEmail, setCustomerEmail] = useState<string>('')
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('')
  const [lines, setLines] = useState<CounterFormLine[]>([])
  const [nextKey, setNextKey] = useState<number>(1)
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
    async function loadBuild() {
      if (quoteId !== null || buildId === null) {
        return
      }
      setLoading(true)
      try {
        const build = await getPcBuild(buildId)
        const formLines: CounterFormLine[] = []
        for (let i = 0; i < build.lines.length; i++) {
          const line = build.lines[i]
          formLines.push({
            key: i + 1,
            lineType: 'STOCK',
            productId: line.productId,
            sku: line.sku,
            name: line.name,
            spec: '',
            quantity: String(line.quantity),
            unitPrice: String(line.price),
            stockQuantity: line.stock,
            imageUrl: line.imageUrl,
          })
        }
        setLines(formLines)
        setNextKey(formLines.length + 1)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadBuild()
  }, [quoteId, buildId])

  useEffect(() => {
    async function loadQuote() {
      if (quoteId === null) {
        return
      }
      setLoading(true)
      try {
        const data = await getQuote(quoteId)
        setQuote(data)
        setCustomerId(data.customerId)
        setCustomerEmail('')
        setCustomerName(data.customerName)
        setCustomerPhone(textOrEmpty(data.customerPhone))
        const formLines = quoteToLines(data)
        setLines(formLines)
        setNextKey(formLines.length + 1)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadQuote()
  }, [quoteId])

  useCustomerPrefill((info) => {
    setCustomerId(info.userId)
    setCustomerEmail(textOrEmpty(info.email))
    setCustomerName(textOrEmpty(info.name))
    setCustomerPhone(textOrEmpty(info.phone))
  })

  function handlePickCustomer(customer: CustomerLookup) {
    setCustomerId(customer.id)
    setCustomerEmail(customer.email)
    setCustomerName(customer.name)
    setCustomerPhone(textOrEmpty(customer.phone))
  }

  function clearCustomer() {
    setCustomerId(null)
    setCustomerEmail('')
  }

  function addProductLine(product: AdminProductItem) {
    const line: CounterFormLine = {
      key: nextKey,
      lineType: 'STOCK',
      productId: product.id,
      sku: product.sku,
      name: product.name,
      spec: '',
      quantity: '1',
      unitPrice: String(product.price),
      stockQuantity: product.quantity,
      imageUrl: product.thumbnail,
    }
    const updated: CounterFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      updated.push(lines[i])
    }
    updated.push(line)
    setLines(updated)
    setNextKey(nextKey + 1)
  }

  function addCustomLine() {
    const line: CounterFormLine = {
      key: nextKey,
      lineType: 'CUSTOM',
      productId: null,
      sku: '',
      name: '',
      spec: '',
      quantity: '1',
      unitPrice: '',
      stockQuantity: null,
      imageUrl: null,
    }
    const updated: CounterFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      updated.push(lines[i])
    }
    updated.push(line)
    setLines(updated)
    setNextKey(nextKey + 1)
  }

  function checkForm(): string {
    if (customerId === null && customerName.trim() === '') {
      return 'Hãy chọn khách có tài khoản hoặc nhập tên khách vãng lai.'
    }
    if (customerId === null && customerPhone.trim() === '') {
      return 'Khách vãng lai phải có số điện thoại.'
    }
    if (lines.length === 0) {
      return 'Đơn phải có ít nhất một dòng hàng.'
    }
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const quantity = Number(line.quantity)
      if (line.name.trim() === '') {
        return 'Dòng ' + (i + 1) + ': chưa nhập tên món.'
      }
      if (!Number.isInteger(quantity) || quantity < 1) {
        return 'Dòng ' + (i + 1) + ': số lượng phải là số nguyên lớn hơn 0.'
      }
      if (line.unitPrice.trim() === '' || isNaN(Number(line.unitPrice)) || Number(line.unitPrice) < 0) {
        return 'Dòng ' + (i + 1) + ': đơn giá phải là số không âm.'
      }
    }
    if (toNumber(shippingFee) < 0 || toNumber(depositAmount) < 0) {
      return 'Phí ship và tiền cọc không được âm.'
    }
    if (!pickupAtStore && shippingAddress.trim() === '') {
      return 'Hãy nhập địa chỉ giao hàng hoặc chọn "Khách nhận tại cửa hàng".'
    }
    return ''
  }

  async function handleSubmit() {
    const message = checkForm()
    if (message !== '') {
      setError(message)
      return
    }
    const requestLines: CounterOrderLineRequest[] = []
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      requestLines.push({
        lineType: line.lineType,
        productId: line.productId,
        name: line.name.trim(),
        spec: line.spec.trim(),
        quantity: Number(line.quantity),
        unitPrice: Number(line.unitPrice),
      })
    }
    let address = ''
    if (!pickupAtStore) {
      address = shippingAddress.trim()
    }
    const data: CounterOrderRequest = {
      quoteId: quoteId,
      customerId: customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      lines: requestLines,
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

  let quoteWarning = ''
  if (quote !== null) {
    if (quote.status === 'ORDERED' || quote.status === 'CANCELLED' || quote.status === 'EXPIRED' || quote.expired) {
      quoteWarning = 'Báo giá đang ở trạng thái "' + getQuoteStatusLabel(quote.status) + '"' + (quote.expired ? ' (đã hết hạn)' : '') + ', hệ thống sẽ không cho lên đơn từ báo giá này.'
    }
  }

  if (loading) {
    return <p className="text-muted">Đang tải báo giá...</p>
  }

  return (
    <div>
      <div className="mb-4">
        <Link to="/admin/orders" className="text-sm text-brand hover:underline">
          ← Danh sách đơn hàng
        </Link>
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Lên đơn tại quầy</h1>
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

      <section className="notch mb-4 border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Khách hàng</h2>
        <div className="grid gap-4 md:grid-cols-2">
          <CustomerSuggestField
            id="counter-customer-name"
            label="Tên khách *"
            value={customerName}
            enabled={customerId === null}
            onChange={setCustomerName}
            onPick={handlePickCustomer}
          />
          <CustomerSuggestField
            id="counter-customer-phone"
            label={customerId === null ? 'Số điện thoại *' : 'Số điện thoại'}
            value={customerPhone}
            enabled={customerId === null}
            onChange={setCustomerPhone}
            onPick={handlePickCustomer}
          />
        </div>
        {customerId !== null && (
          <p className="mt-3 text-sm">
            <span className="notch-sm mr-2 inline-block border border-success bg-soft px-2 py-0.5 font-display text-xs font-semibold text-success">Có tài khoản</span>
            <span className="text-heading">{customerName}</span>
            {customerEmail !== '' && <span className="ml-2 text-muted">{customerEmail}</span>}
            <button type="button" className="ml-3 text-sm text-danger hover:underline" onClick={clearCustomer}>
              Bỏ chọn (khách vãng lai)
            </button>
          </p>
        )}
        {customerId === null && <p className="mt-3 text-xs text-muted">Gõ tên hoặc số điện thoại để chọn khách đã có tài khoản. Khách vãng lai thì cứ nhập, không cần tài khoản.</p>}
      </section>

      <div className="notch mb-4 grid gap-4 border border-line bg-card p-4 md:grid-cols-[1fr_auto] md:items-end">
        <ProductPicker onPick={addProductLine} />
        <Button type="button" onClick={addCustomLine}>
          + Dòng gõ tay
        </Button>
      </div>

      <div className="notch mb-4 overflow-x-auto border border-line bg-card">
        <CounterLinesEditor lines={lines} onChange={setLines} />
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
                <option value="CASH">Tiền mặt tại cửa hàng</option>
                <option value="COD">Thu tiền khi giao (COD)</option>
                <option value="BANK_TRANSFER">Chuyển khoản</option>
              </select>
            </div>
            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={needsAssembly} onChange={(event) => setNeedsAssembly(event.target.checked)} />
              Cần lắp ráp (chuyển cho kỹ thuật viên)
            </label>
            <label className="flex items-center gap-2 text-sm text-heading">
              <input type="checkbox" checked={pickupAtStore} onChange={(event) => setPickupAtStore(event.target.checked)} />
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
                  onChange={(event) => setShippingAddress(event.target.value)}
                />
              </div>
            )}
            <div>
              <label htmlFor="counter-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Ghi chú
              </label>
              <textarea id="counter-note" rows={2} className="input-field" value={note} onChange={(event) => setNote(event.target.value)} />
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
              onChange={(event) => setShippingFee(event.target.value)}
            />
            <FormField
              id="counter-deposit"
              label="Tiền cọc"
              type="number"
              min="0"
              value={depositAmount}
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
          {remaining < 0 && <p className="mt-2 text-xs text-danger">Tiền cọc đang lớn hơn tổng đơn.</p>}
        </section>
      </div>

      <div className="mt-4 flex flex-wrap gap-2">
        <Button type="button" variant="primary" onClick={handleSubmit} disabled={busy}>
          {busy ? 'Đang lưu...' : 'Lên đơn'}
        </Button>
        <Link to="/admin/orders" className="btn btn-secondary">
          Hủy bỏ
        </Link>
      </div>
    </div>
  )
}
