import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { getCategories } from '../../api/catalog'
import {
  cancelReceipt,
  completeReceipt,
  createReceipt,
  getReceipt,
  getReceiptStatusClass,
  getReceiptStatusLabel,
  updateReceipt,
} from '../../api/receipts'
import { getSuppliers } from '../../api/suppliers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ExcelImportButtons from '../../components/admin/ExcelImportButtons'
import ProductPicker from '../../components/admin/ProductPicker'
import ReceiptPrintSheet from '../../components/admin/ReceiptPrintSheet'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { AdminProductItem } from '../../types/admin'
import type { ExcelImportResponse } from '../../types/excel'
import type { CategoryNode } from '../../types/product'
import type { StockReceipt, StockReceiptLineRequest, StockReceiptRequest } from '../../types/receipt'
import type { Supplier } from '../../types/supplier'
import { formatDateTime, formatDay } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import FieldError from '../../components/FieldError'
import { checkWholeNumber, MAX_LINES, MAX_MONEY, MAX_NOTE, MAX_RECEIPT_QUANTITY } from '../../utils/validation'

interface ReceiptFormLine {
  key: number
  isNewProduct: boolean
  productId: number | null
  sku: string
  name: string
  stock: number | null
  newProductName: string
  newProductSku: string
  newProductCategoryId: string
  plannedSalePrice: string
  quantity: string
  purchasePrice: string
}

interface CategoryOption {
  id: number
  label: string
}

function getToday(): string {
  const now = new Date()
  const month = String(now.getMonth() + 1).padStart(2, '0')
  const day = String(now.getDate()).padStart(2, '0')
  return now.getFullYear() + '-' + month + '-' + day
}

function flattenCategories(nodes: CategoryNode[], prefix: string, result: CategoryOption[]) {
  for (let i = 0; i < nodes.length; i++) {
    result.push({ id: nodes[i].id, label: prefix + nodes[i].name })
    flattenCategories(nodes[i].children, prefix + '— ', result)
  }
}

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

function getLineTotal(line: ReceiptFormLine): number {
  const quantity = Number(line.quantity)
  const price = Number(line.purchasePrice)
  if (isNaN(quantity) || isNaN(price)) {
    return 0
  }
  return quantity * price
}

export default function AdminStockReceiptFormPage() {
  const params = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { showToast } = useToast()
  const receiptId = params.id ? Number(params.id) : null

  const [receipt, setReceipt] = useState<StockReceipt | null>(null)
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [categories, setCategories] = useState<CategoryOption[]>([])
  const [supplierId, setSupplierId] = useState<string>('')
  const [receivedDate, setReceivedDate] = useState<string>(getToday())
  const [note, setNote] = useState<string>('')
  const [lines, setLines] = useState<ReceiptFormLine[]>([])
  const [nextKey, setNextKey] = useState<number>(1)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  let isAdmin = false
  if (user !== null && user.role === 'ADMIN') {
    isAdmin = true
  }

  function fillForm(data: StockReceipt) {
    setReceipt(data)
    setSupplierId(data.supplierId === null ? '' : String(data.supplierId))
    setReceivedDate(data.receivedDate === null ? getToday() : data.receivedDate)
    setNote(textOrEmpty(data.note))
    const formLines: ReceiptFormLine[] = []
    for (let i = 0; i < data.lines.length; i++) {
      const line = data.lines[i]
      formLines.push({
        key: i + 1,
        isNewProduct: line.productId === null,
        productId: line.productId,
        sku: textOrEmpty(line.sku),
        name: textOrEmpty(line.name),
        stock: null,
        newProductName: textOrEmpty(line.newProductName),
        newProductSku: textOrEmpty(line.newProductSku),
        newProductCategoryId: line.newProductCategoryId === null ? '' : String(line.newProductCategoryId),
        plannedSalePrice: line.plannedSalePrice === null ? '' : String(line.plannedSalePrice),
        quantity: String(line.quantity),
        purchasePrice: String(line.purchasePrice),
      })
    }
    setLines(formLines)
    setNextKey(data.lines.length + 1)
  }

  useEffect(() => {
    async function loadData() {
      setLoading(true)
      try {
        const supplierData = await getSuppliers('', false)
        setSuppliers(supplierData)
      } catch (err) {
        setSuppliers([])
      }
      try {
        const categoryData = await getCategories()
        const options: CategoryOption[] = []
        flattenCategories(categoryData, '', options)
        setCategories(options)
      } catch (err) {
        setCategories([])
      }
      if (receiptId !== null) {
        try {
          const data = await getReceipt(receiptId)
          fillForm(data)
          setError('')
        } catch (err) {
          setError(getErrorText(err))
        }
      }
      setLoading(false)
    }
    loadData()
  }, [receiptId])

  let editable = true
  if (receipt !== null && receipt.status !== 'DRAFT') {
    editable = false
  }

  function addProductLine(product: AdminProductItem) {
    const newLine: ReceiptFormLine = {
      key: nextKey,
      isNewProduct: false,
      productId: product.id,
      sku: product.sku,
      name: product.name,
      stock: product.quantity,
      newProductName: '',
      newProductSku: '',
      newProductCategoryId: '',
      plannedSalePrice: '',
      quantity: '1',
      purchasePrice: '',
    }
    setLines([...lines, newLine])
    setNextKey(nextKey + 1)
  }

  function addNewProductLine() {
    const newLine: ReceiptFormLine = {
      key: nextKey,
      isNewProduct: true,
      productId: null,
      sku: '',
      name: '',
      stock: null,
      newProductName: '',
      newProductSku: '',
      newProductCategoryId: '',
      plannedSalePrice: '',
      quantity: '1',
      purchasePrice: '',
    }
    setLines([...lines, newLine])
    setNextKey(nextKey + 1)
  }

  function addImportedLines(result: ExcelImportResponse) {
    if (!Array.isArray(result)) {
      return
    }
    const newLines: ReceiptFormLine[] = []
    let key = nextKey
    for (let i = 0; i < result.length; i++) {
      newLines.push({
        key: key,
        isNewProduct: false,
        productId: result[i].productId,
        sku: '',
        name: result[i].productName,
        stock: null,
        newProductName: '',
        newProductSku: '',
        newProductCategoryId: '',
        plannedSalePrice: '',
        quantity: String(result[i].quantity),
        purchasePrice: String(result[i].unitCost),
      })
      key = key + 1
    }
    setLines([...lines, ...newLines])
    setNextKey(key)
  }

  function changeLine(key: number, field: keyof ReceiptFormLine, value: string) {
    const updated: ReceiptFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].key === key) {
        updated.push({ ...lines[i], [field]: value })
      } else {
        updated.push(lines[i])
      }
    }
    setLines(updated)
  }

  function removeLine(key: number) {
    const updated: ReceiptFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].key !== key) {
        updated.push(lines[i])
      }
    }
    setLines(updated)
  }

  function buildRequest(): StockReceiptRequest | null {
    if (lines.length === 0) {
      setError('Phiếu nhập phải có ít nhất một dòng')
      return null
    }
    if (lines.length > MAX_LINES) {
      setError('Một phiếu nhập tối đa ' + MAX_LINES + ' dòng')
      return null
    }
    const requestLines: StockReceiptLineRequest[] = []
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i]
      const quantity = Number(line.quantity)
      const price = Number(line.purchasePrice)
      if (checkWholeNumber(line.quantity, 1, MAX_RECEIPT_QUANTITY) !== '') {
        setError('Dòng ' + (i + 1) + ': số lượng phải là số nguyên từ 1 đến 10.000')
        return null
      }
      if (checkWholeNumber(line.purchasePrice, 0, MAX_MONEY) !== '') {
        setError('Dòng ' + (i + 1) + ': giá nhập phải là số nguyên từ 0 đến 1 tỷ')
        return null
      }
      if (line.isNewProduct && line.newProductName.trim() === '') {
        setError('Dòng ' + (i + 1) + ': hãy nhập tên sản phẩm mới')
        return null
      }
      let plannedSalePrice: number | null = null
      if (line.isNewProduct && line.plannedSalePrice.trim() !== '') {
        plannedSalePrice = Number(line.plannedSalePrice)
        if (checkWholeNumber(line.plannedSalePrice, 0, MAX_MONEY) !== '') {
          setError('Dòng ' + (i + 1) + ': giá bán dự kiến không hợp lệ')
          return null
        }
      }
      if (line.isNewProduct) {
        let categoryId: number | null = null
        if (line.newProductCategoryId !== '') {
          categoryId = Number(line.newProductCategoryId)
        }
        requestLines.push({
          productId: null,
          newProductName: line.newProductName.trim(),
          newProductSku: line.newProductSku.trim() === '' ? null : line.newProductSku.trim(),
          newProductCategoryId: categoryId,
          plannedSalePrice: plannedSalePrice,
          quantity: quantity,
          purchasePrice: price,
        })
      } else {
        requestLines.push({
          productId: line.productId,
          newProductName: null,
          newProductSku: null,
          newProductCategoryId: null,
          plannedSalePrice: null,
          quantity: quantity,
          purchasePrice: price,
        })
      }
    }
    let supplierValue: number | null = null
    if (supplierId !== '') {
      supplierValue = Number(supplierId)
    }
    let dateValue: string | null = null
    if (receivedDate !== '') {
      dateValue = receivedDate
    }
    return { supplierId: supplierValue, receivedDate: dateValue, note: note, lines: requestLines }
  }

  async function saveReceipt(): Promise<StockReceipt | null> {
    const body = buildRequest()
    if (body === null) {
      return null
    }
    if (receipt === null) {
      return await createReceipt(body)
    }
    return await updateReceipt(receipt.id, body)
  }

  async function handleSave() {
    setError('')
    setBusy(true)
    try {
      const saved = await saveReceipt()
      if (saved !== null) {
        showToast('success', 'Đã lưu phiếu nhập ' + saved.receiptCode)
        if (receipt === null) {
          navigate('/admin/stock-receipts/' + saved.id, { replace: true })
        } else {
          fillForm(saved)
        }
      }
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleComplete() {
    if (!window.confirm('Hoàn tất phiếu nhập? Tồn kho sẽ được cộng và phiếu không sửa được nữa.')) {
      return
    }
    setError('')
    setBusy(true)
    try {
      const saved = await saveReceipt()
      if (saved !== null) {
        const done = await completeReceipt(saved.id)
        showToast('success', 'Đã hoàn tất phiếu nhập ' + done.receiptCode)
        if (receipt === null) {
          navigate('/admin/stock-receipts/' + done.id, { replace: true })
        } else {
          fillForm(done)
        }
      }
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function handleCancel() {
    if (receipt === null) {
      return
    }
    let question = 'Hủy phiếu nhập nháp ' + receipt.receiptCode + '?'
    if (receipt.status === 'COMPLETED') {
      question = 'Hủy phiếu đã hoàn tất ' + receipt.receiptCode + '? Tồn kho sẽ bị trừ lại.'
    }
    if (!window.confirm(question)) {
      return
    }
    setError('')
    setBusy(true)
    try {
      const data = await cancelReceipt(receipt.id)
      showToast('success', 'Đã hủy phiếu nhập')
      fillForm(data)
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  let total = 0
  for (let i = 0; i < lines.length; i++) {
    total = total + getLineTotal(lines[i])
  }

  let canCancel = false
  if (receipt !== null && receipt.orderId === null) {
    if (receipt.status === 'DRAFT') {
      canCancel = true
    }
    if (receipt.status === 'COMPLETED' && isAdmin) {
      canCancel = true
    }
  }

  let title = 'Tạo phiếu nhập kho'
  if (receipt !== null) {
    title = 'Phiếu nhập kho ' + receipt.receiptCode
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }

  if (receiptId !== null && receipt === null) {
    return (
      <div>
        <Alert type="error" text={error !== '' ? error : 'Không tìm thấy phiếu nhập'} />
        <Link to="/admin/stock-receipts" className="text-brand hover:underline">
          Về danh sách phiếu nhập
        </Link>
      </div>
    )
  }

  return (
    <div>
      {receipt !== null && <ReceiptPrintSheet receipt={receipt} />}

      <div className="print:hidden">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <Link to="/admin/stock-receipts" className="text-sm text-brand hover:underline">
              ← Danh sách phiếu nhập
            </Link>
            <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">{title}</h1>
          </div>
          {receipt !== null && (
            <span className={'notch-sm inline-block border bg-soft px-3 py-1 font-display text-sm font-semibold tracking-wide ' + getReceiptStatusClass(receipt.status)}>
              {getReceiptStatusLabel(receipt.status)}
            </span>
          )}
        </div>

        {error !== '' && <Alert type="error" text={error} />}

        {receipt !== null && (
          <div className="notch mb-4 grid gap-2 border border-line bg-card p-4 text-sm sm:grid-cols-2 lg:grid-cols-4">
            <p>
              <span className="text-muted">Người lập: </span>
              {receipt.createdBy === null ? '' : receipt.createdBy}
            </p>
            <p>
              <span className="text-muted">Tạo lúc: </span>
              {formatDateTime(receipt.createdAt)}
            </p>
            {receipt.completedAt !== null && (
              <p>
                <span className="text-muted">Hoàn tất lúc: </span>
                {formatDateTime(receipt.completedAt)}
              </p>
            )}
            {receipt.cancelledAt !== null && (
              <p>
                <span className="text-muted">Hủy lúc: </span>
                {formatDateTime(receipt.cancelledAt)}
              </p>
            )}
            {receipt.orderCode !== null && (
              <p>
                <span className="text-muted">Hàng về cho đơn: </span>
                <span className="font-mono">{receipt.orderCode}</span>
              </p>
            )}
          </div>
        )}

        <div className="notch mb-4 grid gap-4 border border-line bg-card p-4 md:grid-cols-3">
          <div>
            <label htmlFor="receipt-supplier" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Nhà cung cấp
            </label>
            {editable && (
              <select id="receipt-supplier" className="input-field" value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
                <option value="">Không chọn</option>
                {suppliers.map((supplier) => (
                  <option key={supplier.id} value={String(supplier.id)}>
                    {supplier.name}
                    {!supplier.isActive && ' (ngừng giao dịch)'}
                  </option>
                ))}
              </select>
            )}
            {!editable && receipt !== null && <p id="receipt-supplier">{receipt.supplierName === null ? '-' : receipt.supplierName}</p>}
          </div>
          <div>
            <label htmlFor="receipt-date" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Ngày nhập
            </label>
            {editable && (
              <input id="receipt-date" type="date" className="input-field" value={receivedDate} onChange={(event) => setReceivedDate(event.target.value)} />
            )}
            {!editable && <p id="receipt-date">{formatDay(receivedDate)}</p>}
          </div>
          <div>
            <label htmlFor="receipt-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Ghi chú
            </label>
            {editable && <input id="receipt-note" className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />}
            {!editable && <p id="receipt-note">{note === '' ? '-' : note}</p>}
          </div>
        </div>

        {editable && (
          <div className="notch mb-4 grid gap-4 border border-line bg-card p-4 md:grid-cols-[1fr_auto] md:items-end">
            <ProductPicker onPick={addProductLine} />
            <div className="flex flex-wrap gap-2">
              <ExcelImportButtons
                templateUrl="/api/admin/stock-receipts/import-template"
                importUrl="/api/admin/stock-receipts/import-lines"
                fileName="mau-nhap-dong-phieu-nhap.xlsx"
                onImported={addImportedLines}
              />
              <Button type="button" onClick={addNewProductLine}>
                + Dòng sản phẩm mới
              </Button>
            </div>
          </div>
        )}

        <div className="notch mb-4 overflow-x-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">#</th>
                <th className="p-3">Sản phẩm</th>
                <th className="p-3">Số lượng</th>
                <th className="p-3">Giá nhập</th>
                <th className="p-3 text-right">Thành tiền</th>
                {editable && <th className="p-3"></th>}
              </tr>
            </thead>
            <tbody>
              {lines.length === 0 && (
                <tr>
                  <td colSpan={6} className="p-4 text-center text-muted">
                    Chưa có dòng nào. Tìm sản phẩm ở trên hoặc thêm dòng sản phẩm mới.
                  </td>
                </tr>
              )}
              {lines.map((line, index) => (
                <tr key={line.key} className="border-t border-line align-top">
                  <td className="p-3 font-mono">{index + 1}</td>
                  <td className="p-3">
                    {!line.isNewProduct && (
                      <div>
                        <p className="font-semibold text-heading">{line.name}</p>
                        <p className="font-mono text-xs text-muted">
                          {line.sku}
                          {line.stock !== null && ' · Tồn hiện tại: ' + line.stock}
                        </p>
                      </div>
                    )}
                    {line.isNewProduct && !editable && (
                      <div>
                        <p className="font-semibold text-heading">{line.newProductName}</p>
                        <p className="font-mono text-xs text-muted">
                          Sản phẩm mới
                          {line.newProductSku !== '' && ' · ' + line.newProductSku}
                          {line.plannedSalePrice !== '' && ' · Giá bán dự kiến ' + formatPrice(Number(line.plannedSalePrice))}
                        </p>
                      </div>
                    )}
                    {line.isNewProduct && editable && (
                      <div className="grid gap-2 sm:grid-cols-2">
                        <p className="text-xs font-semibold uppercase text-warning sm:col-span-2">Sản phẩm mới (tạo ẩn, chờ admin duyệt giá)</p>
                        <input
                          className="input-field sm:col-span-2"
                          placeholder="Tên sản phẩm mới *"
                          maxLength={255}
                          aria-label="Tên sản phẩm mới"
                          value={line.newProductName}
                          onChange={(event) => changeLine(line.key, 'newProductName', event.target.value)}
                        />
                        <input
                          className="input-field font-mono"
                          placeholder="SKU (tùy chọn)"
                          maxLength={64}
                          aria-label="SKU sản phẩm mới"
                          value={line.newProductSku}
                          onChange={(event) => changeLine(line.key, 'newProductSku', event.target.value)}
                        />
                        <input
                          type="number"
                          min="0"
                          className="input-field font-mono"
                          placeholder="Giá bán dự kiến"
                          aria-label="Giá bán dự kiến"
                          value={line.plannedSalePrice}
                          onChange={(event) => changeLine(line.key, 'plannedSalePrice', event.target.value)}
                        />
                        <select
                          className="input-field sm:col-span-2"
                          aria-label="Danh mục sản phẩm mới"
                          value={line.newProductCategoryId}
                          onChange={(event) => changeLine(line.key, 'newProductCategoryId', event.target.value)}
                        >
                          <option value="">Chưa chọn danh mục</option>
                          {categories.map((category) => (
                            <option key={category.id} value={String(category.id)}>
                              {category.label}
                            </option>
                          ))}
                        </select>
                      </div>
                    )}
                  </td>
                  <td className="p-3">
                    {editable && (
                      <input
                        type="number"
                        min="1"
                        className="input-field w-24 font-mono"
                        aria-label="Số lượng"
                        value={line.quantity}
                        onChange={(event) => changeLine(line.key, 'quantity', event.target.value)}
                      />
                    )}
                    {editable && <FieldError text={checkWholeNumber(line.quantity, 1, MAX_RECEIPT_QUANTITY)} />}
                    {!editable && <span className="font-mono">{line.quantity}</span>}
                  </td>
                  <td className="p-3">
                    {editable && (
                      <input
                        type="number"
                        min="0"
                        className="input-field w-36 font-mono"
                        aria-label="Giá nhập"
                        value={line.purchasePrice}
                        onChange={(event) => changeLine(line.key, 'purchasePrice', event.target.value)}
                      />
                    )}
                    {editable && line.purchasePrice !== '' && <FieldError text={checkWholeNumber(line.purchasePrice, 0, MAX_MONEY)} />}
                    {!editable && <span className="font-mono">{formatPrice(Number(line.purchasePrice))}</span>}
                  </td>
                  <td className="p-3 text-right font-mono">{formatPrice(getLineTotal(line))}</td>
                  {editable && (
                    <td className="p-3">
                      <button type="button" onClick={() => removeLine(line.key)} className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10">
                        Xóa
                      </button>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
          <div className="flex justify-end border-t border-line p-4">
            <p className="font-display text-lg font-bold text-heading">
              Tổng tiền nhập: <span className="font-mono text-brand">{formatPrice(total)}</span>
            </p>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {editable && (
            <Button type="button" onClick={handleSave} disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Lưu nháp'}
            </Button>
          )}
          {editable && (
            <Button type="button" variant="primary" onClick={handleComplete} disabled={busy}>
              Hoàn tất nhập kho
            </Button>
          )}
          {receipt !== null && (
            <Button type="button" onClick={() => window.print()}>
              In phiếu
            </Button>
          )}
          {canCancel && (
            <Button type="button" onClick={handleCancel} disabled={busy} className="text-danger">
              Hủy phiếu
            </Button>
          )}
        </div>
        {receipt !== null && receipt.status === 'COMPLETED' && !isAdmin && (
          <p className="mt-3 text-sm text-muted">Chỉ quản trị viên được hủy phiếu nhập đã hoàn tất.</p>
        )}
      </div>
    </div>
  )
}
