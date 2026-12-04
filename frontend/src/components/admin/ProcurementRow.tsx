import { useState } from 'react'
import { Link } from 'react-router-dom'
import { getProcurementStatusClass, getProcurementStatusLabel } from '../../api/procurements'
import type { EditableProcurementStatus, Procurement, ProcurementUpdateRequest } from '../../types/procurement'
import type { Supplier } from '../../types/supplier'
import { formatDay } from '../../utils/formatDate'
import { formatPrice } from '../../utils/formatPrice'
import { checkWholeNumber, MAX_MONEY, MAX_NOTE } from '../../utils/validation'

interface ProcurementRowProps {
  item: Procurement
  suppliers: Supplier[]
  busy: boolean
  onSave: (item: Procurement, data: ProcurementUpdateRequest) => void
  onArrive: (item: Procurement) => void
}

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

export default function ProcurementRow({ item, suppliers, busy, onSave, onArrive }: ProcurementRowProps) {
  let startSupplier = ''
  if (item.supplierId !== null) {
    startSupplier = String(item.supplierId)
  }
  let startPrice = ''
  if (item.purchasePrice !== null) {
    startPrice = String(item.purchasePrice)
  }
  const [supplierId, setSupplierId] = useState<string>(startSupplier)
  const [purchasePrice, setPurchasePrice] = useState<string>(startPrice)
  const [expectedDate, setExpectedDate] = useState<string>(textOrEmpty(item.expectedDate))
  const [status, setStatus] = useState<string>(item.status)
  const [note, setNote] = useState<string>(textOrEmpty(item.note))
  const [error, setError] = useState<string>('')

  const isOpen = item.status === 'NEED_ORDER' || item.status === 'ASKED' || item.status === 'ORDERED'

  function handleSave() {
    const data: ProcurementUpdateRequest = {}
    if (supplierId !== startSupplier && supplierId !== '') {
      data.supplierId = Number(supplierId)
    }
    if (purchasePrice !== startPrice && purchasePrice.trim() !== '') {
      const price = Number(purchasePrice)
      if (checkWholeNumber(purchasePrice, 0, MAX_MONEY) !== '') {
        setError('Giá nhập phải là số nguyên từ 0 đến 1 tỷ')
        return
      }
      data.purchasePrice = price
    }
    if (expectedDate !== textOrEmpty(item.expectedDate) && expectedDate !== '') {
      data.expectedDate = expectedDate
    }
    if (status !== item.status) {
      data.status = status as EditableProcurementStatus
    }
    if (note !== textOrEmpty(item.note)) {
      data.note = note
    }
    setError('')
    onSave(item, data)
  }

  let hasCurrentSupplier = false
  for (let i = 0; i < suppliers.length; i++) {
    if (suppliers[i].id === item.supplierId) {
      hasCurrentSupplier = true
    }
  }

  let itemName = item.name
  if (item.productSku !== null) {
    itemName = item.name + ' (' + item.productSku + ')'
  }

  return (
    <tr className="row-glow border-b border-line align-top even:bg-soft/40">
      <td className="p-2">
        <Link to={'/admin/orders/' + item.orderId} className="font-mono text-brand underline">
          {item.orderCode}
        </Link>
        {item.customerName !== null && <p className="text-xs text-muted">{item.customerName}</p>}
      </td>
      <td className="min-w-[12rem] p-2">
        <p className="text-heading">{itemName}</p>
        {item.lineType === 'CUSTOM' && <p className="text-xs text-accent">Gõ tay</p>}
        {item.spec !== null && item.spec !== '' && <p className="whitespace-pre-line text-xs text-muted">{item.spec}</p>}
      </td>
      <td className="p-2 text-right font-mono">{item.quantity}</td>
      <td className="p-2">
        {isOpen && (
          <select className="input-field min-w-[9rem]" aria-label="Nhà cung cấp" value={supplierId} onChange={(event) => setSupplierId(event.target.value)}>
            <option value="">-- Chọn NCC --</option>
            {!hasCurrentSupplier && item.supplierId !== null && <option value={String(item.supplierId)}>{textOrEmpty(item.supplierName)}</option>}
            {suppliers.map((supplier) => (
              <option key={supplier.id} value={String(supplier.id)}>
                {supplier.name}
              </option>
            ))}
          </select>
        )}
        {!isOpen && <span>{textOrEmpty(item.supplierName)}</span>}
      </td>
      <td className="p-2">
        {isOpen && (
          <input
            type="number"
            min="0"
            className="input-field w-32 font-mono"
            aria-label="Giá nhập"
            value={purchasePrice}
            onChange={(event) => setPurchasePrice(event.target.value)}
          />
        )}
        {!isOpen && item.purchasePrice !== null && <span className="font-mono">{formatPrice(item.purchasePrice)}</span>}
      </td>
      <td className="p-2">
        {isOpen && (
          <input type="date" className="input-field w-40" aria-label="Ngày hẹn" value={expectedDate} onChange={(event) => setExpectedDate(event.target.value)} />
        )}
        {!isOpen && <span>{formatDay(item.expectedDate)}</span>}
      </td>
      <td className="p-2">
        {isOpen && (
          <select className="input-field" aria-label="Trạng thái" value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="NEED_ORDER">{getProcurementStatusLabel('NEED_ORDER')}</option>
            <option value="ASKED">{getProcurementStatusLabel('ASKED')}</option>
            <option value="ORDERED">{getProcurementStatusLabel('ORDERED')}</option>
          </select>
        )}
        {!isOpen && (
          <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold ' + getProcurementStatusClass(item.status)}>
            {getProcurementStatusLabel(item.status)}
          </span>
        )}
        {item.receiptCode !== null && item.receiptId !== null && (
          <p className="mt-1 text-xs">
            Phiếu nhập:{' '}
            <Link to={'/admin/stock-receipts/' + item.receiptId} className="font-mono text-brand underline">
              {item.receiptCode}
            </Link>
          </p>
        )}
      </td>
      <td className="min-w-[10rem] p-2">
        {isOpen && <input className="input-field" aria-label="Ghi chú" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />}
        {!isOpen && <span className="text-muted">{note}</span>}
        {item.updatedByName !== null && <p className="mt-1 text-xs text-muted">Sửa bởi {item.updatedByName}</p>}
        {error !== '' && <p className="mt-1 text-xs text-danger">{error}</p>}
      </td>
      <td className="whitespace-nowrap p-2">
        {isOpen && (
          <div className="flex flex-col gap-1">
            <button type="button" className="btn btn-secondary px-3 py-1 text-xs" disabled={busy} onClick={handleSave}>
              Lưu
            </button>
            <button type="button" className="btn btn-secondary px-3 py-1 text-xs text-success" disabled={busy} onClick={() => onArrive(item)}>
              Hàng đã về
            </button>
          </div>
        )}
      </td>
    </tr>
  )
}
