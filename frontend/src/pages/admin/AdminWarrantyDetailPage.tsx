import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useParams } from 'react-router-dom'
import { getSuppliers } from '../../api/suppliers'
import { changeWarrantyStatus, getWarranty } from '../../api/warranties'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ButtonLink from '../../components/ButtonLink'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { Supplier } from '../../types/supplier'
import type { WarrantyResolution, WarrantyStatus, WarrantyStatusRequest, WarrantyTicket } from '../../types/warranty'
import { getCustomerProfilePath } from '../../utils/customerLinks'
import { formatDateTime, formatDay } from '../../utils/formatDate'
import { readReceiptMethod } from '../../utils/cashLabels'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import {
  getActionLabel,
  getNextWarrantyStatuses,
  getResolutionLabel,
  getWarrantyBadgeClass,
  getWarrantyBadgeText,
  getWarrantyStatusClass,
  getWarrantyStatusLabel,
} from '../../utils/warrantyLabels'

const ALL_RESOLUTIONS: WarrantyResolution[] = ['REPAIRED', 'REPLACED_FROM_VENDOR', 'REPLACED_FROM_STOCK', 'REFUNDED']

export default function AdminWarrantyDetailPage() {
  const params = useParams()
  const ticketId = Number(params.id)
  const { user } = useAuth()
  const { showToast } = useToast()

  const [ticket, setTicket] = useState<WarrantyTicket | null>(null)
  const [error, setError] = useState<string>('')
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [target, setTarget] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [supplierId, setSupplierId] = useState<string>('')
  const [expectedReturnDate, setExpectedReturnDate] = useState<string>('')
  const [resolution, setResolution] = useState<string>('REPAIRED')
  const [refundAmount, setRefundAmount] = useState<string>('')
  const [refundMethod, setRefundMethod] = useState<'CASH' | 'BANK_TRANSFER'>('CASH')
  const [actionError, setActionError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  let role = ''
  if (user !== null) {
    role = user.role
  }
  const isOffice = role === 'ADMIN' || role === 'SALE'

  useEffect(() => {
    async function loadTicket() {
      try {
        const data = await getWarranty(ticketId)
        setTicket(data)
        setError('')
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    loadTicket()
  }, [ticketId])

  useEffect(() => {
    async function loadSuppliers() {
      if (!isOffice) {
        return
      }
      try {
        const data = await getSuppliers('', true)
        setSuppliers(data)
      } catch (err) {
        setSuppliers([])
      }
    }
    loadSuppliers()
  }, [isOffice])

  function getResolutionOptions(): WarrantyResolution[] {
    const list: WarrantyResolution[] = []
    for (let i = 0; i < ALL_RESOLUTIONS.length; i++) {
      if (ALL_RESOLUTIONS[i] === 'REFUNDED' && (!isOffice || ticket === null || ticket.orderId === null)) {
        continue
      }
      list.push(ALL_RESOLUTIONS[i])
    }
    return list
  }

  function openAction(value: string) {
    setTarget(value)
    setNote('')
    setSupplierId('')
    setExpectedReturnDate('')
    setResolution('REPAIRED')
    setRefundAmount('')
    setActionError('')
  }

  function validateAction(): string {
    if (target === 'REJECTED' && note.trim() === '') {
      return 'Hãy nhập lý do từ chối bảo hành'
    }
    if (!isOffice && (target === 'DONE' || target === 'REJECTED') && note.trim() === '') {
      return 'Hãy nhập ghi chú kết quả kiểm tra'
    }
    if (target === 'SENT_TO_VENDOR' && supplierId === '') {
      return 'Hãy chọn nhà cung cấp nhận bảo hành'
    }
    if (target === 'DONE' && resolution === 'REFUNDED') {
      const amount = Number(refundAmount)
      if (!Number.isInteger(amount) || amount <= 0) {
        return 'Số tiền hoàn phải là số nguyên lớn hơn 0'
      }
    }
    return ''
  }

  function buildRequest(): WarrantyStatusRequest {
    const data: WarrantyStatusRequest = {
      status: target as WarrantyStatus,
      note: note.trim(),
      supplierId: null,
      expectedReturnDate: null,
      resolution: null,
      refundAmount: null,
      refundMethod: null,
    }
    if (target === 'SENT_TO_VENDOR') {
      data.supplierId = Number(supplierId)
      if (expectedReturnDate !== '') {
        data.expectedReturnDate = expectedReturnDate
      }
    }
    if (target === 'DONE') {
      data.resolution = resolution as WarrantyResolution
      if (resolution === 'REFUNDED') {
        data.refundAmount = Number(refundAmount)
        data.refundMethod = refundMethod
      }
    }
    return data
  }

  async function handleAction(event: FormEvent) {
    event.preventDefault()
    const problem = validateAction()
    setActionError(problem)
    if (problem !== '') {
      return
    }
    setSaving(true)
    try {
      const data = await changeWarrantyStatus(ticketId, buildRequest())
      setTicket(data)
      setTarget('')
      showToast('success', 'Đã chuyển sang ' + getWarrantyStatusLabel(data.status))
    } catch (err) {
      setActionError(getErrorText(err))
    }
    setSaving(false)
  }

  if (ticket === null) {
    return (
      <div>
        {error !== '' && <Alert type="error" text={error} />}
        {error === '' && <p className="text-muted">Đang tải...</p>}
      </div>
    )
  }

  const nextStatuses = getNextWarrantyStatuses(ticket.status, role)
  const profilePath = getCustomerProfilePath(ticket.customerPhone, null)

  return (
    <div>
      <Link to="/admin/warranties" className="text-sm text-brand underline">
        &larr; Danh sách phiếu bảo hành
      </Link>
      <div className="mb-4 mt-2 flex flex-wrap items-center gap-3">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">
          Phiếu bảo hành <span className="font-mono normal-case">{ticket.code}</span>
        </h1>
        <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getWarrantyStatusClass(ticket.status)}>
          {getWarrantyStatusLabel(ticket.status)}
        </span>
        <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 text-xs font-semibold ' + getWarrantyBadgeClass(ticket.inWarranty)}>
          {getWarrantyBadgeText(ticket.inWarranty)}
        </span>
        <ButtonLink to={'/admin/warranties/' + ticket.id + '/print'} className="ml-auto">
          In phiếu tiếp nhận
        </ButtonLink>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Khách hàng và sản phẩm</h2>
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="inline text-muted">Khách hàng: </dt>
              <dd className="inline text-heading">
                {isOffice && profilePath !== null && (
                  <Link to={profilePath} className="text-brand hover:underline">
                    {ticket.customerName}
                  </Link>
                )}
                {(!isOffice || profilePath === null) && ticket.customerName}
              </dd>
            </div>
            <div>
              <dt className="inline text-muted">SĐT: </dt>
              <dd className="inline font-mono text-heading">{ticket.customerPhone}</dd>
            </div>
            {ticket.orderId !== null && (
              <div>
                <dt className="inline text-muted">Đơn hàng: </dt>
                <dd className="inline font-mono">
                  {isOffice && (
                    <Link to={'/admin/orders/' + ticket.orderId} className="text-brand hover:underline">
                      {ticket.orderCode}
                    </Link>
                  )}
                  {!isOffice && ticket.orderCode}
                </dd>
              </div>
            )}
            <div>
              <dt className="inline text-muted">Sản phẩm: </dt>
              <dd className="inline text-heading">{ticket.productName}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Serial: </dt>
              <dd className="inline font-mono">{ticket.serialNumber === null ? '-' : ticket.serialNumber}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Bảo hành đến: </dt>
              <dd className="inline">{ticket.warrantyUntil === null ? 'Không rõ' : formatDateTime(ticket.warrantyUntil)}</dd>
            </div>
            {ticket.warrantyOverridden === true && (
              <div>
                <dt className="inline text-muted">Lý do đổi tình trạng BH: </dt>
                <dd className="inline">{ticket.overrideReason}</dd>
              </div>
            )}
          </dl>
        </section>

        <section className="notch border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Tình trạng tiếp nhận</h2>
          <dl className="space-y-1 text-sm">
            <div>
              <dt className="inline text-muted">Lỗi khách báo: </dt>
              <dd className="inline whitespace-pre-line">{ticket.issueDescription}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Phụ kiện: </dt>
              <dd className="inline">{ticket.accessories === null ? '-' : ticket.accessories}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Bên ngoài: </dt>
              <dd className="inline">{ticket.physicalCondition === null ? '-' : ticket.physicalCondition}</dd>
            </div>
            <div>
              <dt className="inline text-muted">Nhận lúc: </dt>
              <dd className="inline">{formatDateTime(ticket.receivedAt)}{ticket.createdBy !== null && ' bởi ' + ticket.createdBy}</dd>
            </div>
            {ticket.supplierName !== null && (
              <div>
                <dt className="inline text-muted">Gửi hãng: </dt>
                <dd className="inline">
                  {ticket.supplierName}
                  {ticket.expectedReturnDate !== null && ' · hẹn trả ' + formatDay(ticket.expectedReturnDate)}
                  {ticket.overdue && <span className="ml-1 font-semibold text-danger">(quá hạn)</span>}
                </dd>
              </div>
            )}
            {ticket.resolution !== null && (
              <div>
                <dt className="inline text-muted">Cách xử lý: </dt>
                <dd className="inline font-semibold text-heading">
                  {getResolutionLabel(ticket.resolution)}
                  {ticket.refundAmount !== null && ' · ' + formatPrice(ticket.refundAmount)}
                </dd>
              </div>
            )}
            {ticket.rejectReason !== null && (
              <div>
                <dt className="inline text-muted">Lý do từ chối: </dt>
                <dd className="inline text-danger">{ticket.rejectReason}</dd>
              </div>
            )}
            {ticket.returnedAt !== null && (
              <div>
                <dt className="inline text-muted">Trả khách lúc: </dt>
                <dd className="inline">{formatDateTime(ticket.returnedAt)}</dd>
              </div>
            )}
          </dl>
        </section>
      </div>

      {nextStatuses.length > 0 && (
        <section className="notch mt-6 border border-line bg-card p-4">
          <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Cập nhật trạng thái</h2>
          <div className="mb-3 flex flex-wrap gap-2">
            {nextStatuses.map((value) => (
              <Button key={value} type="button" variant={target === value ? 'primary' : 'secondary'} onClick={() => openAction(value)}>
                {getActionLabel(value)}
              </Button>
            ))}
          </div>
          {target !== '' && (
            <form onSubmit={handleAction} className="grid gap-3 md:grid-cols-2">
              {actionError !== '' && (
                <div className="md:col-span-2">
                  <Alert type="error" text={actionError} />
                </div>
              )}
              {target === 'SENT_TO_VENDOR' && (
                <>
                  <div>
                    <label htmlFor="a-supplier" className="mb-1 block text-sm font-semibold">
                      Nhà cung cấp *
                    </label>
                    <select id="a-supplier" className="input-field" value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
                      <option value="">-- Chọn nhà cung cấp --</option>
                      {suppliers.map((supplier) => (
                        <option key={supplier.id} value={supplier.id}>
                          {supplier.name}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label htmlFor="a-date" className="mb-1 block text-sm font-semibold">
                      Ngày hẹn trả
                    </label>
                    <input id="a-date" type="date" className="input-field" value={expectedReturnDate} onChange={(event) => setExpectedReturnDate(event.target.value)} />
                  </div>
                </>
              )}
              {target === 'DONE' && (
                <>
                  <div>
                    <label htmlFor="a-resolution" className="mb-1 block text-sm font-semibold">
                      Cách xử lý *
                    </label>
                    <select id="a-resolution" className="input-field" value={resolution} onChange={(event) => setResolution(event.target.value)}>
                      {getResolutionOptions().map((value) => (
                        <option key={value} value={value}>
                          {getResolutionLabel(value)}
                        </option>
                      ))}
                    </select>
                  </div>
                  {resolution === 'REFUNDED' && (
                    <div>
                      <label htmlFor="a-refund" className="mb-1 block text-sm font-semibold">
                        Số tiền hoàn *
                      </label>
                      <input id="a-refund" type="number" min={0} className="input-field font-mono" value={refundAmount} onChange={(event) => setRefundAmount(event.target.value)} />
                    </div>
                  )}
                  {resolution === 'REFUNDED' && (
                    <div>
                      <label htmlFor="a-refund-method" className="mb-1 block text-sm font-semibold">
                        Hình thức hoàn *
                      </label>
                      <select
                        id="a-refund-method"
                        className="input-field"
                        value={refundMethod}
                        onChange={(event) => setRefundMethod(readReceiptMethod(event.target.value))}
                      >
                        <option value="CASH">Tiền mặt (cần mở ca)</option>
                        <option value="BANK_TRANSFER">Chuyển khoản</option>
                      </select>
                    </div>
                  )}
                  {resolution === 'REFUNDED' && (
                    <p className="text-sm text-muted md:col-span-2">Hệ thống tự lập phiếu hoàn tiền cho đơn. Không hoàn quá số tiền đơn đã thu.</p>
                  )}
                  {resolution === 'REPLACED_FROM_STOCK' && (
                    <p className="text-sm text-muted md:col-span-2">Hệ thống sẽ trừ 1 sản phẩm trong kho để đổi cho khách.</p>
                  )}
                </>
              )}
              <div className="md:col-span-2">
                <label htmlFor="a-note" className="mb-1 block text-sm font-semibold">
                  Ghi chú{target === 'REJECTED' ? ' / lý do *' : ''}
                </label>
                <textarea id="a-note" rows={2} className="input-field" value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
              <div className="flex gap-2 md:col-span-2">
                <Button type="submit" variant="primary" disabled={saving}>
                  Xác nhận: {getActionLabel(target)}
                </Button>
                <Button type="button" onClick={() => setTarget('')}>
                  Hủy
                </Button>
              </div>
            </form>
          )}
        </section>
      )}

      <section className="notch mt-6 border border-line bg-card p-4">
        <h2 className="mb-3 font-display font-semibold uppercase tracking-wide text-heading">Lịch sử xử lý</h2>
        <ol className="space-y-3 border-l border-line pl-4 text-sm">
          {ticket.history.map((item, index) => (
            <li key={index}>
              <p className="font-semibold text-heading">{getWarrantyStatusLabel(item.toStatus)}</p>
              <p className="text-xs text-muted">
                {formatDateTime(item.changedAt)}
                {item.changedBy !== null && ' · ' + item.changedBy}
              </p>
              {item.note !== null && item.note !== '' && <p className="whitespace-pre-line">{item.note}</p>}
            </li>
          ))}
        </ol>
      </section>
    </div>
  )
}
