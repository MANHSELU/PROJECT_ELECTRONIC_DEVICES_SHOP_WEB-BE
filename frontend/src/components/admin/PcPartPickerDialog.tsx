import { useEffect, useState } from 'react'
import { getPcParts } from '../../api/pcBuilder'
import type { PcPart } from '../../types/pcBuilder'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import ProductThumb from '../ProductThumb'

interface PcPartPickerDialogProps {
  slot: string
  slotLabel: string
  selectedIds: number[]
  onPick: (part: PcPart) => void
  onClose: () => void
}

function getAttributeText(part: PcPart): string {
  const pieces: string[] = []
  const names = Object.keys(part.attributes)
  for (let i = 0; i < names.length; i++) {
    pieces.push(names[i] + ': ' + part.attributes[names[i]])
  }
  return pieces.join(' · ')
}

export default function PcPartPickerDialog({ slot, slotLabel, selectedIds, onPick, onClose }: PcPartPickerDialogProps) {
  const [keyword, setKeyword] = useState<string>('')
  const [onlyCompatible, setOnlyCompatible] = useState<boolean>(true)
  const [parts, setParts] = useState<PcPart[]>([])
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')
  const selectedText = selectedIds.join(',')

  useEffect(() => {
    function handleKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        onClose()
      }
    }
    window.addEventListener('keydown', handleKey)
    return () => {
      window.removeEventListener('keydown', handleKey)
    }
  }, [onClose])

  useEffect(() => {
    let cancelled = false
    const timer = window.setTimeout(async () => {
      setLoading(true)
      try {
        const ids: number[] = []
        if (selectedText !== '') {
          const pieces = selectedText.split(',')
          for (let i = 0; i < pieces.length; i++) {
            ids.push(Number(pieces[i]))
          }
        }
        const data = await getPcParts(slot, keyword, ids)
        if (!cancelled) {
          setParts(data)
          setError('')
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorText(err))
        }
      }
      if (!cancelled) {
        setLoading(false)
      }
    }, 300)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [slot, keyword, selectedText])

  const shownParts: PcPart[] = []
  for (let i = 0; i < parts.length; i++) {
    if (!onlyCompatible || parts[i].compatible) {
      shownParts.push(parts[i])
    }
  }
  const hiddenCount = parts.length - shownParts.length

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pc-picker-title"
        className="notch flex max-h-[90vh] w-full max-w-3xl flex-col border border-line bg-card p-5 shadow-xl"
        onClick={(event) => event.stopPropagation()}
      >
        <div className="mb-3 flex items-center justify-between gap-2">
          <h2 id="pc-picker-title" className="font-display text-lg font-bold uppercase tracking-wide text-heading">
            Chọn {slotLabel}
          </h2>
          <button type="button" className="px-2 text-xl text-muted hover:text-heading" onClick={onClose} aria-label="Đóng">
            ×
          </button>
        </div>
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <input
            type="search"
            className="input-field flex-1"
            placeholder="Tìm theo tên hoặc SKU..."
            autoFocus
            value={keyword}
            onChange={(event) => setKeyword(event.target.value)}
          />
          <label className="flex items-center gap-2 text-sm text-ink">
            <input type="checkbox" checked={onlyCompatible} onChange={(event) => setOnlyCompatible(event.target.checked)} />
            Chỉ hiện linh kiện tương thích
          </label>
        </div>
        <div className="min-h-0 flex-1 overflow-auto border border-line">
          {loading && <p className="p-3 text-sm text-muted">Đang tải...</p>}
          {error !== '' && <p className="p-3 text-sm text-danger">{error}</p>}
          {!loading && error === '' && shownParts.length === 0 && (
            <p className="p-3 text-sm text-muted">Không có linh kiện phù hợp. Kiểm tra danh mục đã gắn nhóm Build PC chưa.</p>
          )}
          {!loading &&
            shownParts.map((part) => (
              <button
                key={part.productId}
                type="button"
                onClick={() => onPick(part)}
                className="flex w-full items-start gap-3 border-b border-line px-3 py-2 text-left text-sm hover:bg-soft"
              >
                <ProductThumb url={part.imageUrl} alt={part.name} size={80} />
                <span className="min-w-0 flex-1">
                  <span className="block font-semibold text-heading">{part.name}</span>
                  <span className="block font-mono text-xs text-muted">{part.sku}</span>
                  <span className="block text-xs text-muted">{getAttributeText(part)}</span>
                  {!part.compatible && part.reason !== null && <span className="block text-xs text-danger">{part.reason}</span>}
                </span>
                <span className="shrink-0 text-right">
                  <span className="block font-mono text-brand">{formatPrice(part.price)}</span>
                  {part.stock > 0 && <span className="font-mono text-xs text-success">Tồn: {part.stock}</span>}
                  {part.stock <= 0 && <span className="font-mono text-xs text-warning">Hết hàng, đặt NCC</span>}
                </span>
              </button>
            ))}
        </div>
        {onlyCompatible && hiddenCount > 0 && (
          <p className="mt-2 text-xs text-muted">Đang ẩn {hiddenCount} linh kiện không tương thích. Bỏ chọn ô lọc để xem.</p>
        )}
      </div>
    </div>
  )
}
