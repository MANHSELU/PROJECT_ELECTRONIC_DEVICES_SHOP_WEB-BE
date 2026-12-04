import { useState } from 'react'
import { getAvailabilityClass, getAvailabilityLabel } from '../../api/quotes'
import type { QuoteFormLine } from '../../types/quote'
import { formatPrice } from '../../utils/formatPrice'
import { getFormLineAvailability, getFormLineTotal, getFormLineUnitPrice } from '../../utils/quoteLines'
import { checkPrice, checkQuantity, checkRequiredText, checkWarranty } from '../../utils/validation'
import FieldError from '../FieldError'
import ProductThumb from '../ProductThumb'

interface QuoteLinesEditorProps {
  lines: QuoteFormLine[]
  readOnly: boolean
  showErrors: boolean
  onChange: (lines: QuoteFormLine[]) => void
}

export default function QuoteLinesEditor({ lines, readOnly, showErrors, onChange }: QuoteLinesEditorProps) {
  const [openKeys, setOpenKeys] = useState<number[]>([])

  function openDetail(key: number) {
    if (!openKeys.includes(key)) {
      setOpenKeys([...openKeys, key])
    }
  }

  function changeLine(key: number, field: keyof QuoteFormLine, value: string) {
    const updated: QuoteFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].key === key) {
        updated.push({ ...lines[i], [field]: value })
      } else {
        updated.push(lines[i])
      }
    }
    onChange(updated)
  }

  function removeLine(key: number) {
    const updated: QuoteFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].key !== key) {
        updated.push(lines[i])
      }
    }
    onChange(updated)
  }

  function moveLine(index: number, step: number) {
    const target = index + step
    if (target < 0 || target >= lines.length) {
      return
    }
    const updated: QuoteFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      updated.push(lines[i])
    }
    const temp = updated[index]
    updated[index] = updated[target]
    updated[target] = temp
    onChange(updated)
  }

  if (lines.length === 0) {
    return <p className="p-4 text-center text-muted">Chưa có dòng nào. Bấm "Thêm sản phẩm" để chọn hàng.</p>
  }

  return (
    <table className="w-full text-left text-sm">
      <thead className="bg-soft">
        <tr className="font-display text-xs uppercase tracking-wide text-muted">
          <th className="p-3">#</th>
          <th className="p-3">Sản phẩm / thông số</th>
          <th className="p-3">SL</th>
          <th className="p-3">Đơn giá</th>
          <th className="p-3">BH (tháng)</th>
          <th className="p-3">Tình trạng</th>
          <th className="p-3 text-right">Thành tiền</th>
          {!readOnly && <th className="p-3"></th>}
        </tr>
      </thead>
      <tbody>
        {lines.map((line, index) => {
          const availability = getFormLineAvailability(line)
          const showDetail = openKeys.includes(line.key) || line.spec !== '' || line.note !== ''
          const fixed = readOnly || line.lineType === 'STOCK'
          let nameError = ''
          if (showErrors || line.name !== '') {
            nameError = checkRequiredText(line.name, 'Tên hàng', 1, 255)
          }
          const quantityError = checkQuantity(line.quantity)
          let priceError = ''
          let warrantyError = ''
          if (!fixed) {
            if (showErrors || line.unitPrice !== '') {
              priceError = checkPrice(line.unitPrice)
            }
            warrantyError = checkWarranty(line.warrantyMonths)
          }
          let warrantyText = line.warrantyMonths
          if (warrantyText === '') {
            warrantyText = '—'
          }
          return (
            <tr key={line.key} className="border-t border-line align-top">
              <td className="p-3 font-mono">
                <div className="flex h-11 items-center">{index + 1}</div>
              </td>
              <td className="min-w-[20rem] p-3">
                <div className="flex items-start gap-3">
                  <ProductThumb url={line.imageUrl} alt={line.name} size={44} />
                  <div className="min-w-0 flex-1">
                    {readOnly && (
                      <div>
                        <p className="flex min-h-[2.75rem] items-center font-semibold text-heading">{line.name}</p>
                        {line.lineType === 'STOCK' && <p className="font-mono text-xs text-muted">{line.sku}</p>}
                        {line.spec !== '' && <p className="whitespace-pre-line text-xs text-muted">{line.spec}</p>}
                        {line.note !== '' && <p className="text-xs italic text-muted">{line.note}</p>}
                      </div>
                    )}
                    {!readOnly && (
                      <div className="grid gap-2">
                        <input
                          className="input-field h-11"
                          placeholder="Tên sản phẩm *"
                          aria-label="Tên sản phẩm"
                          value={line.name}
                          onChange={(event) => changeLine(line.key, 'name', event.target.value)}
                        />
                        <FieldError text={nameError} />
                        <div className="flex flex-wrap items-center gap-3 text-xs">
                          {line.lineType === 'STOCK' && <span className="font-mono text-muted">{line.sku}</span>}
                          {line.lineType === 'CUSTOM' && <span className="font-semibold text-accent">Hàng ngoài danh mục</span>}
                          {!showDetail && (
                            <button type="button" className="text-brand hover:underline" onClick={() => openDetail(line.key)}>
                              + Mô tả
                            </button>
                          )}
                        </div>
                        {showDetail && (
                          <>
                            <textarea
                              rows={2}
                              className="input-field text-xs"
                              placeholder="Thông số (tùy chọn)"
                              maxLength={1000}
                              aria-label="Thông số"
                              value={line.spec}
                              onFocus={() => openDetail(line.key)}
                              onChange={(event) => changeLine(line.key, 'spec', event.target.value)}
                            />
                            <input
                              className="input-field text-xs"
                              placeholder="Ghi chú dòng (tùy chọn)"
                              maxLength={1000}
                              aria-label="Ghi chú dòng"
                              value={line.note}
                              onFocus={() => openDetail(line.key)}
                              onChange={(event) => changeLine(line.key, 'note', event.target.value)}
                            />
                          </>
                        )}
                      </div>
                    )}
                  </div>
                </div>
              </td>
              <td className="p-3">
                {readOnly && <div className="flex h-11 items-center font-mono">{line.quantity}</div>}
                {!readOnly && (
                  <input
                    type="number"
                    min="1"
                    className="input-field h-11 w-20 font-mono"
                    aria-label="Số lượng"
                    value={line.quantity}
                    onChange={(event) => changeLine(line.key, 'quantity', event.target.value)}
                  />
                )}
                {!readOnly && <FieldError text={quantityError} />}
              </td>
              <td className="p-3">
                {fixed && <div className="flex h-11 items-center whitespace-nowrap font-mono">{formatPrice(getFormLineUnitPrice(line))}</div>}
                {!fixed && (
                  <input
                    type="number"
                    min="0"
                    className="input-field h-11 w-40 font-mono"
                    placeholder="Đơn giá *"
                    aria-label="Đơn giá"
                    value={line.unitPrice}
                    onChange={(event) => changeLine(line.key, 'unitPrice', event.target.value)}
                  />
                )}
                <FieldError text={priceError} />
              </td>
              <td className="p-3">
                {fixed && <div className="flex h-11 items-center font-mono">{warrantyText}</div>}
                {!fixed && (
                  <input
                    type="number"
                    min="0"
                    className="input-field h-11 w-20 font-mono"
                    aria-label="Bảo hành (tháng)"
                    value={line.warrantyMonths}
                    onChange={(event) => changeLine(line.key, 'warrantyMonths', event.target.value)}
                  />
                )}
                <FieldError text={warrantyError} />
              </td>
              <td className="p-3">
                <div className="flex h-11 items-center">
                  <span className={'notch-sm inline-block whitespace-nowrap border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + getAvailabilityClass(availability)}>
                    {getAvailabilityLabel(availability)}
                  </span>
                </div>
                {line.stockQuantity !== null && <p className="font-mono text-xs text-muted">Tồn: {line.stockQuantity}</p>}
              </td>
              <td className="p-3 font-mono">
                <div className="flex h-11 items-center justify-end whitespace-nowrap">{formatPrice(getFormLineTotal(line))}</div>
              </td>
              {!readOnly && (
                <td className="whitespace-nowrap p-3">
                  <div className="flex h-11 items-center">
                  <button type="button" onClick={() => moveLine(index, -1)} className="px-1 text-muted hover:text-brand" aria-label="Chuyển lên">
                    ↑
                  </button>
                  <button type="button" onClick={() => moveLine(index, 1)} className="px-1 text-muted hover:text-brand" aria-label="Chuyển xuống">
                    ↓
                  </button>
                  <button type="button" onClick={() => removeLine(line.key)} className="notch-sm ml-1 px-2 py-1 font-semibold text-danger hover:bg-danger/10">
                    Xóa
                  </button>
                  </div>
                </td>
              )}
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
