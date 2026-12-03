import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { checkPcBuild, createPcBuild, getPcSlots, updatePcBuild } from '../../api/pcBuilder'
import { isMultiSlot } from '../../utils/buildSlots'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import ProductThumb from '../../components/ProductThumb'
import PcPartPickerDialog from '../../components/admin/PcPartPickerDialog'
import SavedPcBuildsDialog from '../../components/admin/SavedPcBuildsDialog'
import { useToast } from '../../context/ToastContext'
import type { PcBuild, PcBuildCheckResult, PcBuildItem, PcBuildRequest, PcPart, PcSlot, SelectedPart } from '../../types/pcBuilder'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'

function toItems(parts: SelectedPart[]): PcBuildItem[] {
  const items: PcBuildItem[] = []
  for (let i = 0; i < parts.length; i++) {
    items.push({ productId: parts[i].productId, quantity: parts[i].quantity })
  }
  return items
}

function getSelectedIds(parts: SelectedPart[]): number[] {
  const ids: number[] = []
  for (let i = 0; i < parts.length; i++) {
    ids.push(parts[i].productId)
  }
  return ids
}

function getPartsOfSlot(parts: SelectedPart[], slot: string): SelectedPart[] {
  const result: SelectedPart[] = []
  for (let i = 0; i < parts.length; i++) {
    if (parts[i].slot === slot) {
      result.push(parts[i])
    }
  }
  return result
}

function getIssueClass(level: string): string {
  if (level === 'ERROR') {
    return 'border-danger text-danger'
  }
  return 'border-warning text-warning'
}

export default function AdminPcBuilderPage() {
  const navigate = useNavigate()
  const { showToast } = useToast()

  const [slots, setSlots] = useState<PcSlot[]>([])
  const [parts, setParts] = useState<SelectedPart[]>([])
  const [nextKey, setNextKey] = useState<number>(1)
  const [buildId, setBuildId] = useState<number | null>(null)
  const [buildName, setBuildName] = useState<string>('')
  const [buildNote, setBuildNote] = useState<string>('')
  const [isTemplate, setIsTemplate] = useState<boolean>(false)
  const [dirty, setDirty] = useState<boolean>(false)
  const [result, setResult] = useState<PcBuildCheckResult | null>(null)
  const [pickerSlot, setPickerSlot] = useState<PcSlot | null>(null)
  const [savedOpen, setSavedOpen] = useState<boolean>(false)
  const [error, setError] = useState<string>('')
  const [busy, setBusy] = useState<boolean>(false)

  useEffect(() => {
    async function loadSlots() {
      try {
        const data = await getPcSlots()
        setSlots(data)
      } catch (err) {
        setError(getErrorText(err))
      }
    }
    loadSlots()
  }, [])

  useEffect(() => {
    let cancelled = false
    async function runCheck() {
      try {
        const data = await checkPcBuild(toItems(parts))
        if (!cancelled) {
          setResult(data)
        }
      } catch (err) {
        if (!cancelled) {
          setError(getErrorText(err))
        }
      }
    }
    runCheck()
    return () => {
      cancelled = true
    }
  }, [parts])

  function changeParts(updated: SelectedPart[]) {
    setParts(updated)
    setDirty(true)
  }

  function handlePick(part: PcPart) {
    if (pickerSlot === null) {
      return
    }
    const slot = pickerSlot.slot
    const updated: SelectedPart[] = []
    let merged = false
    for (let i = 0; i < parts.length; i++) {
      const current = parts[i]
      if (current.slot === slot && !isMultiSlot(slot)) {
        continue
      }
      if (current.slot === slot && current.productId === part.productId) {
        updated.push({ ...current, quantity: current.quantity + 1 })
        merged = true
        continue
      }
      updated.push(current)
    }
    if (!merged) {
      updated.push({
        key: nextKey,
        slot: slot,
        productId: part.productId,
        name: part.name,
        sku: part.sku,
        price: part.price,
        stock: part.stock,
        quantity: 1,
        imageUrl: part.imageUrl,
      })
      setNextKey(nextKey + 1)
    }
    changeParts(updated)
    setPickerSlot(null)
  }

  function removePart(key: number) {
    const updated: SelectedPart[] = []
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].key !== key) {
        updated.push(parts[i])
      }
    }
    changeParts(updated)
  }

  function changeQuantity(key: number, text: string) {
    let quantity = Number(text)
    if (!Number.isInteger(quantity) || quantity < 1) {
      quantity = 1
    }
    const updated: SelectedPart[] = []
    for (let i = 0; i < parts.length; i++) {
      if (parts[i].key === key) {
        updated.push({ ...parts[i], quantity: quantity })
      } else {
        updated.push(parts[i])
      }
    }
    changeParts(updated)
  }

  function openSavedBuild(build: PcBuild) {
    const loaded: SelectedPart[] = []
    let skipped = 0
    for (let i = 0; i < build.lines.length; i++) {
      const line = build.lines[i]
      if (line.slot === null) {
        skipped = skipped + 1
        continue
      }
      loaded.push({
        key: i + 1,
        slot: line.slot,
        productId: line.productId,
        name: line.name,
        sku: line.sku,
        price: line.price,
        stock: line.stock,
        quantity: line.quantity,
        imageUrl: line.imageUrl,
      })
    }
    setParts(loaded)
    setNextKey(build.lines.length + 1)
    if (build.canEdit) {
      setBuildId(build.id)
      setIsTemplate(build.template)
    } else {
      setBuildId(null)
      setIsTemplate(false)
    }
    setBuildName(build.name)
    setBuildNote(build.note === null ? '' : build.note)
    setDirty(false)
    setSavedOpen(false)
    if (skipped > 0) {
      showToast('error', 'Có ' + skipped + ' linh kiện không còn thuộc nhóm Build PC nên đã bỏ qua')
    } else {
      showToast('success', 'Đã mở cấu hình ' + build.name)
    }
  }

  function startNewBuild() {
    setParts([])
    setBuildId(null)
    setBuildName('')
    setBuildNote('')
    setIsTemplate(false)
    setDirty(false)
  }

  function makeRequest(template: boolean): PcBuildRequest {
    let name = buildName.trim()
    if (name === '') {
      name = 'Cấu hình ' + new Date().toLocaleString('vi-VN')
    }
    return { name: name, note: buildNote, template: template, items: toItems(parts) }
  }

  async function saveBuild(): Promise<PcBuild> {
    if (buildId === null) {
      return await createPcBuild(makeRequest(isTemplate))
    }
    return await updatePcBuild(buildId, makeRequest(isTemplate))
  }

  async function handleSave() {
    if (parts.length === 0) {
      setError('Hãy chọn ít nhất một linh kiện trước khi lưu')
      return
    }
    setError('')
    setBusy(true)
    try {
      const saved = await saveBuild()
      setBuildId(saved.id)
      setBuildName(saved.name)
      setDirty(false)
      showToast('success', 'Đã lưu cấu hình ' + saved.name)
    } catch (err) {
      setError(getErrorText(err))
    }
    setBusy(false)
  }

  async function getBuildIdForNextStep(): Promise<number> {
    if (buildId !== null && !dirty) {
      return buildId
    }
    if (buildId !== null && !isTemplate) {
      const updated = await updatePcBuild(buildId, makeRequest(false))
      return updated.id
    }
    const created = await createPcBuild(makeRequest(false))
    return created.id
  }

  async function goToNextStep(path: string) {
    if (parts.length === 0) {
      setError('Hãy chọn ít nhất một linh kiện')
      return
    }
    setError('')
    setBusy(true)
    try {
      const id = await getBuildIdForNextStep()
      setBusy(false)
      navigate(path + '?buildId=' + id)
    } catch (err) {
      setError(getErrorText(err))
      setBusy(false)
    }
  }

  let errorCount = 0
  let warningCount = 0
  if (result !== null) {
    for (let i = 0; i < result.issues.length; i++) {
      if (result.issues[i].level === 'ERROR') {
        errorCount = errorCount + 1
      } else {
        warningCount = warningCount + 1
      }
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Build PC</h1>
        <div className="flex flex-wrap gap-2">
          <Button type="button" onClick={() => setSavedOpen(true)}>
            Mở cấu hình đã lưu
          </Button>
          <Button type="button" onClick={startNewBuild}>
            Cấu hình mới
          </Button>
        </div>
      </div>

      {error !== '' && <Alert type="error" text={error} />}

      <div className="grid gap-4 lg:grid-cols-[1fr_320px] lg:items-start">
        <div className="space-y-4">
          <div className="notch grid gap-3 border border-line bg-card p-4 md:grid-cols-2">
            <div>
              <label htmlFor="build-name" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Tên cấu hình
              </label>
              <input
                id="build-name"
                className="input-field"
                placeholder="Ví dụ: PC Gaming 25 triệu"
                value={buildName}
                onChange={(event) => {
                  setBuildName(event.target.value)
                  setDirty(true)
                }}
              />
            </div>
            <div>
              <label htmlFor="build-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                Ghi chú
              </label>
              <input
                id="build-note"
                className="input-field"
                value={buildNote}
                onChange={(event) => {
                  setBuildNote(event.target.value)
                  setDirty(true)
                }}
              />
            </div>
            <label className="flex items-center gap-2 text-sm text-ink">
              <input
                type="checkbox"
                checked={isTemplate}
                onChange={(event) => {
                  setIsTemplate(event.target.checked)
                  setDirty(true)
                }}
              />
              Lưu làm cấu hình mẫu (sale đều xem được)
            </label>
            {buildId !== null && <p className="text-sm text-muted">Đang sửa cấu hình đã lưu #{buildId}{dirty ? ' (chưa lưu thay đổi)' : ''}</p>}
          </div>

          <div className="notch border border-line bg-card">
            {slots.map((slot) => {
              const slotParts = getPartsOfSlot(parts, slot.slot)
              return (
                <div key={slot.slot} className="flex flex-wrap items-start gap-3 border-b border-line p-3 last:border-b-0">
                  <div className="w-28 shrink-0 pt-1 font-display text-sm font-semibold uppercase tracking-wide text-heading">{slot.label}</div>
                  <div className="min-w-0 flex-1 space-y-2">
                    {slotParts.length === 0 && (
                      <div className="flex items-center gap-3">
                        <ProductThumb url={null} alt={slot.label} size={64} />
                        <p className="text-sm text-muted">Chưa chọn</p>
                      </div>
                    )}
                    {slotParts.map((part) => (
                      <div key={part.key} className="flex flex-wrap items-center gap-3 text-sm">
                        <ProductThumb url={part.imageUrl} alt={part.name} size={64} />
                        <span className="min-w-0 flex-1">
                          <span className="block font-semibold text-heading">{part.name}</span>
                          <span className="font-mono text-xs text-muted">
                            {part.sku} · {formatPrice(part.price)}
                            {part.quantity > part.stock && <span className="text-warning"> · Tồn {part.stock}, sẽ đặt NCC</span>}
                          </span>
                        </span>
                        {isMultiSlot(slot.slot) && (
                          <input
                            type="number"
                            min={1}
                            aria-label={'Số lượng ' + part.name}
                            className="input-field w-20 font-mono"
                            value={part.quantity}
                            onChange={(event) => changeQuantity(part.key, event.target.value)}
                          />
                        )}
                        <button type="button" className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10" onClick={() => removePart(part.key)}>
                          Bỏ
                        </button>
                      </div>
                    ))}
                  </div>
                  <Button type="button" onClick={() => setPickerSlot(slot)}>
                    {slotParts.length > 0 && !isMultiSlot(slot.slot) ? 'Đổi' : 'Chọn'}
                  </Button>
                </div>
              )
            })}
          </div>
        </div>

        <aside className="notch space-y-3 border border-line bg-card p-4 lg:sticky lg:top-4">
          <p className="font-display text-lg font-bold text-heading">
            Tổng tiền: <span className="font-mono text-brand">{formatPrice(result === null ? 0 : result.total)}</span>
          </p>
          <div className="text-sm">
            <p>
              <span className="text-muted">Công suất ước tính: </span>
              <span className="font-mono">{result === null ? 0 : result.estimatedWatt}W</span>
            </p>
            <p>
              <span className="text-muted">Nguồn khuyến nghị: </span>
              <span className="font-mono">{result === null ? 0 : result.recommendedWatt}W</span>
            </p>
          </div>
          <div>
            <h2 className="mb-1 font-display text-sm font-semibold uppercase tracking-wide text-heading">
              Kiểm tra ({errorCount} lỗi, {warningCount} cảnh báo)
            </h2>
            {result !== null && result.issues.length === 0 && <p className="text-sm text-success">Cấu hình tương thích.</p>}
            <ul className="space-y-1">
              {result !== null &&
                result.issues.map((issue, index) => (
                  <li key={index} className={'notch-sm border-l-4 bg-soft px-2 py-1 text-sm ' + getIssueClass(issue.level)}>
                    {issue.message}
                  </li>
                ))}
            </ul>
          </div>
          <div className="flex flex-col gap-2">
            <Button type="button" variant="primary" onClick={handleSave} disabled={busy}>
              {busy ? 'Đang xử lý...' : 'Lưu cấu hình'}
            </Button>
            <Button type="button" onClick={() => goToNextStep('/admin/quotes/new')} disabled={busy}>
              Tạo báo giá
            </Button>
            <Button type="button" onClick={() => goToNextStep('/admin/orders/new')} disabled={busy}>
              Lên đơn tại quầy
            </Button>
          </div>
        </aside>
      </div>

      {pickerSlot !== null && (
        <PcPartPickerDialog
          slot={pickerSlot.slot}
          slotLabel={pickerSlot.label}
          selectedIds={getSelectedIds(parts)}
          onPick={handlePick}
          onClose={() => setPickerSlot(null)}
        />
      )}
      {savedOpen && <SavedPcBuildsDialog onOpen={openSavedBuild} onClose={() => setSavedOpen(false)} />}
    </div>
  )
}
