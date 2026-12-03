import { useState } from 'react'
import type { CounterFormLine } from '../../types/counterOrder'
import { formatPrice } from '../../utils/formatPrice'
import { getCounterLineTotal, getShortage, toNumber } from '../../utils/counterLines'
import ProductThumb from '../ProductThumb'

interface CounterLinesEditorProps {
  lines: CounterFormLine[]
  onChange: (lines: CounterFormLine[]) => void
}

export default function CounterLinesEditor({ lines, onChange }: CounterLinesEditorProps) {
  const [openKeys, setOpenKeys] = useState<number[]>([])

  function openDetail(key: number) {
    if (!openKeys.includes(key)) {
      setOpenKeys([...openKeys, key])
    }
  }

  function changeLine(key: number, field: keyof CounterFormLine, value: string) {
    const updated: CounterFormLine[] = []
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
    const updated: CounterFormLine[] = []
    for (let i = 0; i < lines.length; i++) {
      if (lines[i].key !== key) {
        updated.push(lines[i])
      }
    }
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
          <th className="p-3">Tình trạng</th>
          <th className="p-3 text-right">Thành tiền</th>
          <th className="p-3"></th>
        </tr>
      </thead>
      <tbody>
        {lines.map((line, index) => {
          const shortage = getShortage(line)
          const showDetail = openKeys.includes(line.key) || line.spec !== ''
          return (
            <tr key={line.key} className="border-t border-line align-top">
              <td className="p-3 font-mono">
                <div className="flex h-11 items-center">{index + 1}</div>
              </td>
              <td className="min-w-[20rem] p-3">
                <div className="flex items-start gap-3">
                  <ProductThumb url={line.imageUrl} alt={line.name} size={44} />
                  <div className="min-w-0 flex-1">
                    <div className="grid gap-2">
                      <input
                        className="input-field h-11"
                        placeholder="Tên món *"
                        aria-label="Tên món"
                        value={line.name}
                        onChange={(event) => changeLine(line.key, 'name', event.target.value)}
                      />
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
                        <textarea
                          rows={2}
                          className="input-field text-xs"
                          placeholder="Thông số (tùy chọn)"
                          aria-label="Thông số"
                          value={line.spec}
                          onFocus={() => openDetail(line.key)}
                          onChange={(event) => changeLine(line.key, 'spec', event.target.value)}
                        />
                      )}
                    </div>
                  </div>
                </div>
              </td>
              <td className="p-3">
                <input
                  type="number"
                  min="1"
                  className="input-field h-11 w-20 font-mono"
                  aria-label="Số lượng"
                  value={line.quantity}
                  onChange={(event) => changeLine(line.key, 'quantity', event.target.value)}
                />
              </td>
              <td className="p-3">
                {line.lineType === 'STOCK' && <div className="flex h-11 items-center whitespace-nowrap font-mono">{formatPrice(toNumber(line.unitPrice))}</div>}
                {line.lineType === 'CUSTOM' && (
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
              </td>
              <td className="p-3 text-xs">
                <div className="flex h-11 items-center">
                  {line.lineType === 'STOCK' && shortage === 0 && <p className="text-success">Đủ hàng</p>}
                  {shortage > 0 && <p className="text-warning">Thiếu {shortage}, sẽ đặt NCC</p>}
                  {line.lineType === 'CUSTOM' && <p className="text-warning">Sẽ đặt NCC</p>}
                </div>
                {line.lineType === 'STOCK' && line.stockQuantity !== null && <p className="font-mono text-muted">Tồn: {line.stockQuantity}</p>}
              </td>
              <td className="p-3 font-mono">
                <div className="flex h-11 items-center justify-end whitespace-nowrap">{formatPrice(getCounterLineTotal(line))}</div>
              </td>
              <td className="whitespace-nowrap p-3">
                <div className="flex h-11 items-center">
                <button type="button" onClick={() => removeLine(line.key)} className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10">
                  Xóa
                </button>
                </div>
              </td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )
}
