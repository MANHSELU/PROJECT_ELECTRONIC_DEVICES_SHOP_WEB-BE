import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { getPcBuild } from '../../api/pcBuilder'
import {
  cancelQuote,
  createQuote,
  getQuote,
  getQuoteStatusClass,
  getQuoteStatusLabel,
  getShareLink,
  sendQuote,
  updateQuote,
} from '../../api/quotes'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import CustomerSuggestField from '../../components/admin/CustomerSuggestField'
import ProductPickerDialog from '../../components/admin/ProductPickerDialog'
import QuoteLinesEditor from '../../components/admin/QuoteLinesEditor'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import { useCustomerPrefill } from '../../hooks/useCustomerPrefill'
import type { AdminProductItem } from '../../types/admin'
import type { CustomerLookup } from '../../types/counterOrder'
import type { Quote, QuoteFormLine, QuoteLineRequest, QuoteRequest } from '../../types/quote'
import { formatDateTime } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import { getFormLineTotal } from '../../utils/quoteLines'
import { getCustomerProfilePath } from '../../utils/customerLinks'
import { canDoSales } from '../../utils/roles'
import {
  checkName,
  checkPhone,
  checkPrice,
  checkQuantity,
  checkRequiredText,
  checkText,
  checkWarranty,
  MAX_LINES,
  MAX_NOTE,
  MAX_VALID_DAYS,
} from '../../utils/validation'

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

function toInputDateTime(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value.slice(0, 16)
}

function toApiDateTime(value: string): string {
  return value + ':00'
}

export default function AdminQuoteFormPage() {
  const params = useParams()
  const navigate = useNavigate()
  const { showToast } = useToast()
  const { user } = useAuth()
  const canSell = user !== null && canDoSales(user.role)
  const quoteId = params.id ? Number(params.id) : null
  const [searchParams] = useSearchParams()
  const buildIdText = searchParams.get('buildId')
  let buildId: number | null = null
  if (buildIdText !== null && buildIdText !== '' && !isNaN(Number(buildIdText))) {
    buildId = Number(buildIdText)
  }

  const [quote, setQuote] = useState<Quote | null>(null)
  const [customerId, setCustomerId] = useState<number | null>(null)
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('')
  const [customerNote, setCustomerNote] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [validUntil, setValidUntil] = useState<string>('')
  const [validUntilChanged, setValidUntilChanged] = useState<boolean>(false)
  const [lines, setLines] = useState<QuoteFormLine[]>([])
  const [nextKey, setNextKey] = useState<number>(1)
  const [showErrors, setShowErrors] = useState<boolean>(false)
  const [nameTouched, setNameTouched] = useState<boolean>(false)
  const [phoneTouched, setPhoneTouched] = useState<boolean>(false)
  const [pickerOpen, setPickerOpen] = useState<boolean>(false)
  const [dirty, setDirty] = useState<boolean>(false)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  useCustomerPrefill((info) => {
    if (quoteId === null) {
      setCustomerId(info.userId)
      setCustomerName(textOrEmpty(info.name))
      setCustomerPhone(textOrEmpty(info.phone))
    }
  })

  function fillForm(data: Quote) {
    setQuote(data)
    setCustomerId(data.customerId)
    setCustomerName(data.customerName)
    setCustomerPhone(textOrEmpty(data.customerPhone))
    setCustomerNote(textOrEmpty(data.customerNote))
    setNote(textOrEmpty(data.note))
    setValidUntil(toInputDateTime(data.validUntil))
    setValidUntilChanged(false)
    const formLines: QuoteFormLine[] = []
    for (let i = 0; i < data.lines.length; i++) {
      const line = data.lines[i]
      formLines.push({
        key: i + 1,
        lineType: line.lineType,
        productId: line.productId,
        sku: textOrEmpty(line.sku),
        name: line.name,
        spec: textOrEmpty(line.spec),
        quantity: String(line.quantity),
        unitPrice: String(line.unitPrice),
        basePrice: null,
        warrantyMonths: line.warrantyMonths === null ? '' : String(line.warrantyMonths),
        note: textOrEmpty(line.note),
        stockQuantity: line.stockQuantity,
        imageUrl: line.imageUrl,
      })
    }
    setLines(formLines)
    setNextKey(data.lines.length + 1)
    setDirty(false)
    setShowErrors(false)
    setNameTouched(false)
    setPhoneTouched(false)
  }

  useEffect(() => {
    async function loadBuild(id: number) {
      try {
        const build = await getPcBuild(id)
        const formLines: QuoteFormLine[] = []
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
            basePrice: line.price,
            warrantyMonths: '',
            note: '',
            stockQuantity: line.stock,
            imageUrl: line.imageUrl,
          })
        }
        setLines(formLines)
        setNextKey(formLines.length + 1)
        setNote('Từ cấu hình Build PC: ' + build.name)
        setDirty(true)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
    }

    async function loadQuote() {
      if (quoteId === null) {
        if (buildId !== null) {
          await loadBuild(buildId)
        }
        setLoading(false)
        return
      }
      setLoading(true)
      try {
        const data = await getQuote(quoteId)
        fillForm(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadQuote()
  }, [quoteId, buildId])

  let status = 'DRAFT'
  if (quote !== null) {
    status = quote.status
  }
  let isClosed = false
  if (status === 'ORDERED' || status === 'CANCELLED') {
    isClosed = true
  }
  let readOnly = false
  if (isClosed || !canSell) {
    readOnly = true
  }
  let readOnlyText = 'Bạn chỉ xem báo giá, không sửa được.'
  if (isClosed) {
    readOnlyText = 'Báo giá ' + getQuoteStatusLabel(status).toLowerCase() + ', chỉ xem, không sửa được.'
  }
  let isExpired = false
  if (status === 'EXPIRED' || (quote !== null && quote.expired)) {
    isExpired = true
  }
  let canOrder = false
  if (canSell && quote !== null && (status === 'DRAFT' || status === 'SENT') && !isExpired) {
    canOrder = true
  }
  let canCancel = false
  if (quote !== null && !readOnly) {
    canCancel = true
  }
  let canShare = false
  if (quote !== null && status !== 'DRAFT') {
    canShare = true
  }

  function handleLinesChange(updated: QuoteFormLine[]) {
    setLines(updated)
    setDirty(true)
  }

  function addProductLine(product: AdminProductItem, quantity: string) {
    const newLine: QuoteFormLine = {
      key: nextKey,
      lineType: 'STOCK',
      productId: product.id,
      sku: product.sku,
      name: product.name,
      spec: '',
      quantity: quantity,
      unitPrice: '',
      basePrice: product.price,
      warrantyMonths: product.warrantyMonths === null ? '' : String(product.warrantyMonths),
      note: '',
      stockQuantity: product.quantity,
      imageUrl: product.thumbnail,
    }
    setLines([...lines, newLine])
    setNextKey(nextKey + 1)
    setDirty(true)
  }

  function getProductIds(): number[] {
    const ids: number[] = []
    for (let i = 0; i < lines.length; i++) {
      const productId = lines[i].productId
      if (productId !== null) {
        ids.push(productId)
      }
    }
    return ids
  }

  function addCustomLine() {
    const newLine: QuoteFormLine = {
      key: nextKey,
      lineType: 'CUSTOM',
      productId: null,
      sku: '',
      name: '',
      spec: '',
      quantity: '1',
      unitPrice: '',
      basePrice: null,
      warrantyMonths: '',
      note: '',
      stockQuantity: null,
      imageUrl: null,
    }
    setLines([...lines, newLine])
    setNextKey(nextKey + 1)
    setDirty(true)
  }

  function handlePickCustomer(customer: CustomerLookup) {
    setCustomerId(customer.id)
    setCustomerName(customer.name)
    setCustomerPhone(textOrEmpty(customer.phone))
    setDirty(true)
  }

  function checkValidUntil(): string {
    if (validUntil === '' || (quote !== null && !validUntilChanged)) {
      return ''
    }
    const time = new Date(validUntil).getTime()
    if (time <= Date.now()) {
      return 'Hạn báo giá phải sau thời điểm hiện tại'
    }
    if (time > Date.now() + MAX_VALID_DAYS * 24 * 60 * 60 * 1000) {
      return 'Hạn báo giá tối đa ' + MAX_VALID_DAYS + ' ngày'
    }
    return ''
  }

  function hasLineError(): boolean {
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      if (checkRequiredText(line.name, 'Tên hàng', 1, 255) !== '' || checkQuantity(line.quantity) !== '') {
        return true
      }
      if (line.lineType === 'CUSTOM' && (checkPrice(line.unitPrice) !== '' || checkWarranty(line.warrantyMonths) !== '')) {
        return true
      }
    }
    return false
  }

  function buildRequest(): QuoteRequest | null {
    setShowErrors(true)
    if (lines.length === 0) {
      setError('Báo giá phải có ít nhất một dòng')
      return null
    }
    if (lines.length > MAX_LINES) {
      setError('Một báo giá tối đa ' + MAX_LINES + ' dòng')
      return null
    }
    const hasFieldError =
      checkName(customerName, 'Tên khách hàng') !== '' ||
      checkPhone(customerPhone) !== '' ||
      checkText(customerNote, 'Nhu cầu của khách', MAX_NOTE) !== '' ||
      checkText(note, 'Ghi chú nội bộ', MAX_NOTE) !== '' ||
      checkValidUntil() !== ''
    if (hasFieldError || hasLineError()) {
      setError('Hãy sửa các ô đang báo đỏ rồi lưu lại')
      return null
    }
    const requestLines: QuoteLineRequest[] = []
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      let unitPrice: number | null = null
      let warrantyMonths: number | null = null
      if (line.lineType === 'CUSTOM') {
        unitPrice = Number(line.unitPrice)
        if (line.warrantyMonths.trim() !== '') {
          warrantyMonths = Number(line.warrantyMonths)
        }
      }
      requestLines.push({
        lineType: line.lineType,
        productId: line.productId,
        name: line.name.trim(),
        spec: line.spec,
        quantity: Number(line.quantity),
        unitPrice: unitPrice,
        warrantyMonths: warrantyMonths,
        note: line.note,
      })
    }
    let validUntilValue: string | null = null
    if (validUntil !== '' && (quote === null || validUntilChanged)) {
      validUntilValue = toApiDateTime(validUntil)
    }
    if (status === 'EXPIRED' && validUntilValue === null) {
      setError('Báo giá đã hết hạn: hãy chọn hạn báo giá mới trước khi lưu')
      return null
    }
    return {
      customerId: customerId,
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      customerNote: customerNote,
      validUntil: validUntilValue,
      note: note,
      lines: requestLines,
    }
  }

  async function saveQuote(): Promise<Quote | null> {
    const body = buildRequest()
    if (body === null) {
      return null
    }
    if (quote === null) {
      return await createQuote(body)
    }
    return await updateQuote(quote.id, body)
  }

  async function handleSave() {
    setError('')
    setBusy(true)
    try {
      const saved = await saveQuote()
      if (saved !== null) {
        showToast('success', 'Đã lưu báo giá ' + saved.quoteCode)
        if (quote === null) {
          navigate('/admin/quotes/' + saved.id, { replace: true })
        } else {
          fillForm(saved)
        }
      }
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleSend() {
    setError('')
    setBusy(true)
    try {
      const saved = await saveQuote()
      if (saved !== null) {
        const sent = await sendQuote(saved.id)
        showToast('success', 'Đã chuyển báo giá sang "Đã gửi". Hãy sao chép link gửi khách.')
        if (quote === null) {
          navigate('/admin/quotes/' + sent.id, { replace: true })
        } else {
          fillForm(sent)
        }
      }
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleCancel() {
    if (quote === null) {
      return
    }
    if (!window.confirm('Hủy báo giá ' + quote.quoteCode + '? Báo giá đã hủy không sửa và không lên đơn được nữa.')) {
      return
    }
    setError('')
    setBusy(true)
    try {
      const data = await cancelQuote(quote.id)
      showToast('success', 'Đã hủy báo giá')
      fillForm(data)
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleCopyLink() {
    if (quote === null) {
      return
    }
    const link = getShareLink(quote.shareToken)
    try {
      await navigator.clipboard.writeText(link)
      showToast('success', 'Đã sao chép link báo giá')
    } catch (err) {
      window.prompt('Sao chép link báo giá:', link)
    }
  }

  function handleOrder() {
    if (quote === null) {
      return
    }
    navigate('/admin/orders/new?quoteId=' + quote.id)
  }

  const canSuggest = !readOnly && customerId === null
  let nameError = ''
  if (!readOnly && (showErrors || nameTouched)) {
    nameError = checkName(customerName, 'Tên khách hàng')
  }
  let phoneError = ''
  if (!readOnly && (showErrors || phoneTouched)) {
    phoneError = checkPhone(customerPhone)
  }

  const showOrder = canOrder && !dirty
  const showSave = !readOnly && !showOrder
  const linkClass = 'text-brand hover:underline disabled:opacity-50'

  let total = 0
  for (let i = 0; i < lines.length; i++) {
    total = total + getFormLineTotal(lines[i])
  }

  let hasAutoPrice = false
  for (let i = 0; i < lines.length; i++) {
    if (lines[i].lineType === 'STOCK') {
      hasAutoPrice = true
    }
  }

  let title = 'Lập báo giá'
  if (quote !== null) {
    title = 'Chi tiết báo giá ' + quote.quoteCode
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }

  if (quoteId !== null && quote === null) {
    return (
      <div>
        <Alert type="error" text={error !== '' ? error : 'Không tìm thấy báo giá'} />
        <Link to="/admin/quotes" className="text-brand hover:underline">
          Về danh sách báo giá
        </Link>
      </div>
    )
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <div>
          <Link to="/admin/quotes" className="text-sm text-brand hover:underline">
            ← Danh sách báo giá
          </Link>
          <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">{title}</h1>
          {quote !== null && getCustomerProfilePath(quote.customerPhone, quote.customerId) !== null && (
            <Link to={String(getCustomerProfilePath(quote.customerPhone, quote.customerId))} className="text-sm text-brand hover:underline">
              Hồ sơ khách: {quote.customerName}
            </Link>
          )}
        </div>
        {quote !== null && (
          <div className="flex flex-wrap items-center gap-4 text-sm">
            {canSell && status === 'DRAFT' && (
              <button type="button" className={linkClass} onClick={handleSend} disabled={busy}>
                Gửi khách
              </button>
            )}
            {canShare && (
              <button type="button" className={linkClass} onClick={handleCopyLink}>
                Sao chép link
              </button>
            )}
            <Link to={'/admin/quotes/' + quote.id + '/print'} className={linkClass}>
              In
            </Link>
            <span className={'notch-sm inline-block border bg-soft px-3 py-1 font-display text-sm font-semibold tracking-wide ' + getQuoteStatusClass(status)}>
              {getQuoteStatusLabel(status)}
            </span>
          </div>
        )}
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      {isExpired && !readOnly && (
        <p role="status" className="notch-sm mb-4 border border-warning bg-soft p-3 text-sm text-warning">
          Báo giá đã hết hạn. Chọn hạn báo giá mới rồi bấm Lưu để dùng lại (báo giá sẽ về trạng thái Đã gửi).
        </p>
      )}
      {readOnly && (
        <p role="status" className="notch-sm mb-4 border border-line-strong bg-soft p-3 text-sm text-muted">
          {readOnlyText}
        </p>
      )}

      {quote !== null && (
        <div className="notch mb-4 grid gap-2 border border-line bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <p>
            <span className="text-muted">Người lập: </span>
            {quote.createdBy === null ? '' : quote.createdBy}
          </p>
          <p>
            <span className="text-muted">Tạo lúc: </span>
            {formatDateTime(quote.createdAt)}
          </p>
          {quote.updatedAt !== null && (
            <p>
              <span className="text-muted">Cập nhật lúc: </span>
              {formatDateTime(quote.updatedAt)}
            </p>
          )}
          {canShare && (
            <p className="truncate">
              <span className="text-muted">Link: </span>
              <a href={getShareLink(quote.shareToken)} target="_blank" rel="noreferrer" className="font-mono text-xs text-brand hover:underline">
                {'/bao-gia/' + quote.shareToken}
              </a>
            </p>
          )}
        </div>
      )}

      <div className="notch mb-4 grid gap-4 border border-line bg-card p-4 md:grid-cols-2">
        <CustomerSuggestField
          id="quote-customer-name"
          label="Tên khách hàng *"
          value={customerName}
          enabled={canSuggest}
          disabled={readOnly}
          error={nameError}
          onLeave={() => setNameTouched(true)}
          onChange={(value) => {
            setCustomerId(null)
            setCustomerName(value)
            setDirty(true)
          }}
          onPick={handlePickCustomer}
        />
        <CustomerSuggestField
          id="quote-customer-phone"
          label="Số điện thoại *"
          value={customerPhone}
          enabled={canSuggest}
          disabled={readOnly}
          error={phoneError}
          onLeave={() => setPhoneTouched(true)}
          onChange={(value) => {
            setCustomerId(null)
            setCustomerPhone(value)
            setDirty(true)
          }}
          onPick={handlePickCustomer}
        />
        {customerId !== null && (
          <p className="text-sm md:col-span-2">
            <span className="notch-sm mr-2 inline-block border border-success bg-soft px-2 py-0.5 font-display text-xs font-semibold text-success">Có tài khoản</span>
            {!readOnly && (
              <button type="button" className="text-sm text-danger hover:underline" onClick={() => {
                setCustomerId(null)
                setDirty(true)
              }}>
                Bỏ chọn (khách vãng lai)
              </button>
            )}
          </p>
        )}
        <FormField
          id="quote-customer-note"
          label="Nhu cầu / ghi chú của khách"
          value={customerNote}
          disabled={readOnly}
          error={checkText(customerNote, 'Nhu cầu của khách', MAX_NOTE)}
          onChange={(event) => {
            setCustomerNote(event.target.value)
            setDirty(true)
          }}
        />
        <div>
          <FormField
            id="quote-valid-until"
            label="Hạn báo giá"
            type="datetime-local"
            value={validUntil}
            disabled={readOnly}
            error={checkValidUntil()}
            onChange={(event) => {
              setValidUntil(event.target.value)
              setValidUntilChanged(true)
              setDirty(true)
            }}
          />
          {quote === null && <p className="mt-1 text-xs text-muted">Để trống thì hệ thống đặt 3 ngày kể từ lúc lưu.</p>}
        </div>
        <div className="md:col-span-2">
          <label htmlFor="quote-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
            Ghi chú nội bộ
          </label>
          <textarea
            id="quote-note"
            rows={2}
            className="input-field"
            value={note}
            maxLength={MAX_NOTE}
            disabled={readOnly}
            onChange={(event) => {
              setNote(event.target.value)
              setDirty(true)
            }}
          />
        </div>
      </div>

      <div className="notch mb-4 overflow-x-auto border border-line bg-card">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-line p-3">
          <h2 className="font-display font-semibold uppercase tracking-wide text-heading">Hàng trong báo giá</h2>
          {!readOnly && (
            <div className="flex flex-wrap gap-2">
              <Button type="button" variant="primary" onClick={() => setPickerOpen(true)}>
                + Thêm sản phẩm
              </Button>
              <Button type="button" onClick={addCustomLine}>
                + Hàng ngoài danh mục
              </Button>
            </div>
          )}
        </div>
        <QuoteLinesEditor lines={lines} readOnly={readOnly} showErrors={showErrors} onChange={handleLinesChange} />
        <div className="flex flex-col items-end gap-1 border-t border-line p-4">
          <p className="font-display text-lg font-bold text-heading">
            Tổng cộng: <span className="font-mono text-brand">{formatPrice(total)}</span>
          </p>
          {hasAutoPrice && !readOnly && (
            <p className="text-xs text-muted">Giá lấy theo giá bán của sản phẩm. Mua số lượng nhiều được tính giá bậc khi lưu, nên tổng hiện tại là tạm tính.</p>
          )}
        </div>
      </div>

      {pickerOpen && <ProductPickerDialog addedIds={getProductIds()} onPick={addProductLine} onClose={() => setPickerOpen(false)} />}

      <div className="flex flex-wrap gap-2">
        {showSave && (
          <Button type="button" variant="primary" onClick={handleSave} disabled={busy}>
            {busy ? 'Đang xử lý...' : 'Lưu báo giá'}
          </Button>
        )}
        {showOrder && (
          <Button type="button" variant="primary" onClick={handleOrder} disabled={busy}>
            Lên đơn
          </Button>
        )}
        {canCancel && (
          <Button type="button" onClick={handleCancel} disabled={busy} className="text-danger">
            Hủy báo giá
          </Button>
        )}
        {quote === null && (
          <Link to="/admin/quotes" className="btn btn-secondary">
            Hủy
          </Link>
        )}
      </div>
      {canSell && quote !== null && status === 'DRAFT' && (
        <p className="mt-3 text-sm text-muted">Báo giá nháp chưa có link cho khách. Bấm "Gửi khách" ở góc trên để lấy link.</p>
      )}
    </div>
  )
}
