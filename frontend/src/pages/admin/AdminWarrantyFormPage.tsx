import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { getAdminOrder } from '../../api/admin'
import { createWarranty, lookupSoldLines } from '../../api/warranties'
import Button from '../../components/Button'
import { useToast } from '../../context/ToastContext'
import type { WarrantyLookupLine, WarrantyRequest } from '../../types/warranty'
import { formatDateTime } from '../../utils/formatDate'
import { getErrorText } from '../../utils/errors'
import { getWarrantyBadgeClass, getWarrantyBadgeText } from '../../utils/warrantyLabels'
import { checkName, MAX_NOTE } from '../../utils/validation'

function getDecisionValue(inWarranty: boolean | null): string {
  if (inWarranty === true) {
    return 'yes'
  }
  if (inWarranty === false) {
    return 'no'
  }
  return ''
}

export default function AdminWarrantyFormPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()
  const [searchParams] = useSearchParams()
  const orderIdParam = searchParams.get('orderId')

  const [step, setStep] = useState<number>(1)
  const [keyword, setKeyword] = useState<string>('')
  const [lines, setLines] = useState<WarrantyLookupLine[]>([])
  const [searched, setSearched] = useState<boolean>(false)
  const [searching, setSearching] = useState<boolean>(false)
  const [selectedLine, setSelectedLine] = useState<WarrantyLookupLine | null>(null)

  const [productName, setProductName] = useState<string>('')
  const [customerName, setCustomerName] = useState<string>('')
  const [customerPhone, setCustomerPhone] = useState<string>('')
  const [serialNumber, setSerialNumber] = useState<string>('')
  const [issueDescription, setIssueDescription] = useState<string>('')
  const [accessories, setAccessories] = useState<string>('')
  const [physicalCondition, setPhysicalCondition] = useState<string>('')
  const [decision, setDecision] = useState<string>('')
  const [overrideReason, setOverrideReason] = useState<string>('')
  const [errors, setErrors] = useState<string[]>([])
  const [saving, setSaving] = useState<boolean>(false)

  useEffect(() => {
    async function prefillFromOrder() {
      if (orderIdParam === null) {
        return
      }
      try {
        const order = await getAdminOrder(Number(orderIdParam))
        setKeyword(order.orderCode)
        await runLookup(order.orderCode)
      } catch (err) {
        setErrors([getErrorText(err)])
      }
    }
    prefillFromOrder()
  }, [orderIdParam])

  async function runLookup(text: string) {
    setSearching(true)
    try {
      const data = await lookupSoldLines(text)
      setLines(data)
      setSearched(true)
      setErrors([])
    } catch (err) {
      setErrors([getErrorText(err)])
    }
    setSearching(false)
  }

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    if (keyword.trim() === '') {
      setErrors(['Hãy nhập số điện thoại hoặc mã đơn hàng'])
      return
    }
    runLookup(keyword)
  }

  function chooseLine(line: WarrantyLookupLine) {
    setSelectedLine(line)
    setProductName(line.productName)
    setCustomerName(line.customerName)
    setCustomerPhone(line.customerPhone)
    if (line.inWarranty === null) {
      setDecision('no')
    } else {
      setDecision(getDecisionValue(line.inWarranty))
    }
    setOverrideReason('')
    setErrors([])
    setStep(2)
  }

  function chooseManual() {
    setSelectedLine(null)
    setProductName('')
    setCustomerName('')
    setCustomerPhone('')
    setDecision('no')
    setOverrideReason('')
    setErrors([])
    setStep(2)
  }

  function isOverriding(): boolean {
    if (selectedLine === null || selectedLine.inWarranty === null || decision === '') {
      return false
    }
    return getDecisionValue(selectedLine.inWarranty) !== decision
  }

  function validate(): string[] {
    const list: string[] = []
    if (productName.trim() === '') {
      list.push('Hãy nhập tên sản phẩm')
    }
    if (checkName(customerName, 'Tên khách') !== '') {
      list.push(checkName(customerName, 'Tên khách'))
    }
    if (!/^0\d{9}$/.test(customerPhone.replace(/\s/g, ''))) {
      list.push('Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0')
    }
    if (issueDescription.trim() === '') {
      list.push('Hãy mô tả lỗi khách báo')
    }
    if (isOverriding() && overrideReason.trim() === '') {
      list.push('Hãy nhập lý do đổi tình trạng bảo hành')
    }
    return list
  }

  function buildRequest(): WarrantyRequest {
    let inWarranty: boolean | null = null
    if (decision === 'yes') {
      inWarranty = true
    }
    if (decision === 'no') {
      inWarranty = false
    }
    let orderDetailId: number | null = null
    let productId: number | null = null
    if (selectedLine !== null) {
      orderDetailId = selectedLine.orderDetailId
      productId = selectedLine.productId
    }
    return {
      orderDetailId: orderDetailId,
      productId: productId,
      productName: productName.trim(),
      serialNumber: serialNumber.trim(),
      customerName: customerName.trim(),
      customerPhone: customerPhone.trim(),
      issueDescription: issueDescription.trim(),
      accessories: accessories.trim(),
      physicalCondition: physicalCondition.trim(),
      inWarranty: inWarranty,
      overrideReason: overrideReason.trim(),
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const problems = validate()
    setErrors(problems)
    if (problems.length > 0) {
      return
    }
    setSaving(true)
    try {
      const ticket = await createWarranty(buildRequest())
      showToast('success', 'Đã tạo phiếu ' + ticket.code)
      navigate('/admin/warranties/' + ticket.id)
    } catch (err) {
      setErrors([getErrorText(err)])
    }
    setSaving(false)
  }

  return (
    <div>
      <Link to="/admin/warranties" className="text-sm text-brand underline">
        &larr; Danh sách phiếu bảo hành
      </Link>
      <h1 className="mb-4 mt-2 font-display text-2xl font-bold uppercase tracking-wide text-heading">Tiếp nhận bảo hành</h1>

      {errors.length > 0 && (
        <div role="alert" className="notch-sm mb-4 border border-danger bg-card p-3 text-sm text-danger">
          {errors.map((item) => (
            <p key={item}>{item}</p>
          ))}
        </div>
      )}

      {step === 1 && (
        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Bước 1: Tìm sản phẩm khách đã mua</h2>
          <form onSubmit={handleSearch} className="mb-4 flex flex-wrap items-end gap-3">
            <div className="min-w-[16rem] flex-1">
              <label htmlFor="lookup-keyword" className="mb-1 block text-sm font-semibold text-ink">
                Số điện thoại hoặc mã đơn hàng
              </label>
              <input
                id="lookup-keyword"
                type="search"
                className="input-field"
                value={keyword}
                onChange={(event) => setKeyword(event.target.value)}
              />
            </div>
            <Button type="submit" variant="primary" disabled={searching}>
              Tìm
            </Button>
            <Button type="button" onClick={chooseManual}>
              Nhập tay
            </Button>
          </form>

          {searching && <p className="text-muted">Đang tìm...</p>}
          {searched && !searching && lines.length === 0 && (
            <p className="text-muted">Không tìm thấy sản phẩm đã giao nào. Có thể bấm "Nhập tay" nếu khách không mua tại cửa hàng.</p>
          )}
          {lines.length > 0 && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="font-display text-xs uppercase tracking-wide text-muted">
                    <th className="p-2">Đơn</th>
                    <th className="p-2">Sản phẩm</th>
                    <th className="p-2">Khách</th>
                    <th className="p-2">Ngày bán</th>
                    <th className="p-2">Bảo hành đến</th>
                    <th className="p-2"></th>
                  </tr>
                </thead>
                <tbody>
                  {lines.map((line) => (
                    <tr key={line.orderDetailId} className="border-t border-line">
                      <td className="p-2 font-mono">{line.orderCode}</td>
                      <td className="p-2">
                        <p className="text-heading">{line.productName}</p>
                        <p className="text-xs text-muted">SL: {line.quantity}</p>
                      </td>
                      <td className="p-2">
                        <p>{line.customerName}</p>
                        <p className="font-mono text-xs text-muted">{line.customerPhone}</p>
                      </td>
                      <td className="p-2">{line.soldAt === null ? '' : formatDateTime(line.soldAt)}</td>
                      <td className="p-2">
                        <p>{line.warrantyUntil === null ? 'Không rõ' : formatDateTime(line.warrantyUntil)}</p>
                        <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 text-xs font-semibold ' + getWarrantyBadgeClass(line.inWarranty)}>
                          {getWarrantyBadgeText(line.inWarranty)}
                        </span>
                      </td>
                      <td className="p-2 text-right">
                        <Button type="button" onClick={() => chooseLine(line)}>
                          Chọn
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {step === 2 && (
        <form onSubmit={handleSubmit} className="notch border border-line bg-card p-4">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-display font-semibold uppercase tracking-wide text-heading">Bước 2: Thông tin tiếp nhận</h2>
            <Button type="button" onClick={() => setStep(1)}>
              Chọn lại sản phẩm
            </Button>
          </div>

          {selectedLine === null && <p className="mb-4 text-sm text-muted">Nhập tay sản phẩm không mua tại cửa hàng.</p>}
          {selectedLine !== null && (
            <div className="notch-sm mb-4 border border-line bg-soft p-3 text-sm">
              <p>
                Đơn <span className="font-mono">{selectedLine.orderCode}</span> · {selectedLine.productName}
              </p>
              <p>
                Bảo hành đến: {selectedLine.warrantyUntil === null ? 'Không rõ' : formatDateTime(selectedLine.warrantyUntil)}{' '}
                <span className={'notch-sm inline-block border bg-card px-2 py-0.5 text-xs font-semibold ' + getWarrantyBadgeClass(selectedLine.inWarranty)}>
                  {getWarrantyBadgeText(selectedLine.inWarranty)}
                </span>
              </p>
            </div>
          )}

          <div className="grid gap-4 md:grid-cols-2">
            <div>
              <label htmlFor="w-product" className="mb-1 block text-sm font-semibold">
                Sản phẩm *
              </label>
              <input id="w-product" className="input-field" maxLength={255} value={productName} onChange={(event) => setProductName(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-serial" className="mb-1 block text-sm font-semibold">
                Số serial
              </label>
              <input id="w-serial" className="input-field font-mono" maxLength={100} value={serialNumber} onChange={(event) => setSerialNumber(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-customer" className="mb-1 block text-sm font-semibold">
                Tên khách hàng *
              </label>
              <input id="w-customer" className="input-field" maxLength={100} value={customerName} onChange={(event) => setCustomerName(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-phone" className="mb-1 block text-sm font-semibold">
                Số điện thoại *
              </label>
              <input id="w-phone" className="input-field font-mono" value={customerPhone} onChange={(event) => setCustomerPhone(event.target.value)} />
            </div>
            <div className="md:col-span-2">
              <label htmlFor="w-issue" className="mb-1 block text-sm font-semibold">
                Lỗi khách báo *
              </label>
              <textarea id="w-issue" rows={3} className="input-field" maxLength={MAX_NOTE} value={issueDescription} onChange={(event) => setIssueDescription(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-accessories" className="mb-1 block text-sm font-semibold">
                Phụ kiện kèm theo
              </label>
              <input id="w-accessories" className="input-field" maxLength={MAX_NOTE} placeholder="Hộp, cáp, sạc..." value={accessories} onChange={(event) => setAccessories(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-condition" className="mb-1 block text-sm font-semibold">
                Tình trạng bên ngoài
              </label>
              <input id="w-condition" className="input-field" maxLength={MAX_NOTE} placeholder="Trầy xước, móp méo..." value={physicalCondition} onChange={(event) => setPhysicalCondition(event.target.value)} />
            </div>
            <div>
              <label htmlFor="w-decision" className="mb-1 block text-sm font-semibold">
                Tình trạng bảo hành
              </label>
              <select id="w-decision" className="input-field" value={decision} onChange={(event) => setDecision(event.target.value)}>
                <option value="yes">Còn bảo hành</option>
                <option value="no">Hết bảo hành / tính phí</option>
              </select>
            </div>
            {isOverriding() && (
              <div>
                <label htmlFor="w-reason" className="mb-1 block text-sm font-semibold">
                  Lý do đổi tình trạng bảo hành *
                </label>
                <input id="w-reason" className="input-field" maxLength={MAX_NOTE} value={overrideReason} onChange={(event) => setOverrideReason(event.target.value)} />
              </div>
            )}
          </div>

          <div className="mt-4 flex justify-end">
            <Button type="submit" variant="primary" disabled={saving}>
              Tạo phiếu tiếp nhận
            </Button>
          </div>
        </form>
      )}
    </div>
  )
}
