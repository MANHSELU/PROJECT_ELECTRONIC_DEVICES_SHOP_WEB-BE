import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createVoucher, deactivateVoucher, getAdminVouchers, updateVoucher } from '../../api/vouchers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import Pagination from '../../components/admin/Pagination'
import { useAuth } from '../../context/AuthContext'
import { useToast } from '../../context/ToastContext'
import type { Voucher, VoucherType } from '../../types/extras'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'
import { checkMoney, checkPrice, checkWholeNumber, MAX_MONEY, MAX_USAGE_LIMIT } from '../../utils/validation'

const PAGE_SIZE = 12

function toInputDate(value: string): string {
  if (!value) {
    return ''
  }
  return value.slice(0, 16)
}

function toApiDate(value: string): string {
  return value + ':00'
}

function describeValue(voucher: Voucher): string {
  if (voucher.type === 'PERCENT') {
    return voucher.value + '%'
  }
  return formatPrice(voucher.value)
}

export default function AdminVouchersPage() {
  const { showToast } = useToast()
  const { user } = useAuth()
  let canManage = false
  if (user !== null && user.role === 'ADMIN') {
    canManage = true
  }
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [code, setCode] = useState<string>('')
  const [type, setType] = useState<VoucherType>('PERCENT')
  const [value, setValue] = useState<string>('')
  const [minOrderAmount, setMinOrderAmount] = useState<string>('0')
  const [maxDiscount, setMaxDiscount] = useState<string>('')
  const [startAt, setStartAt] = useState<string>('')
  const [endAt, setEndAt] = useState<string>('')
  const [usageLimit, setUsageLimit] = useState<string>('')
  const [isActive, setIsActive] = useState<boolean>(true)
  const [formError, setFormError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  async function loadVouchers(pageNumber: number) {
    setLoading(true)
    try {
      const data = await getAdminVouchers(pageNumber, PAGE_SIZE)
      setVouchers(data.items)
      setTotalPages(data.totalPages)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadVouchers(page)
  }, [page])

  function openAddForm() {
    setEditingId(null)
    setCode('')
    setType('PERCENT')
    setValue('')
    setMinOrderAmount('0')
    setMaxDiscount('')
    setStartAt('')
    setEndAt('')
    setUsageLimit('')
    setIsActive(true)
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(voucher: Voucher) {
    setEditingId(voucher.id)
    setCode(voucher.code)
    setType(voucher.type)
    setValue(String(voucher.value))
    setMinOrderAmount(String(voucher.minOrderAmount))
    setMaxDiscount(voucher.maxDiscount === null ? '' : String(voucher.maxDiscount))
    setStartAt(toInputDate(voucher.startAt))
    setEndAt(toInputDate(voucher.endAt))
    setUsageLimit(voucher.usageLimit === null ? '' : String(voucher.usageLimit))
    setIsActive(voucher.isActive)
    setFormError('')
    setFormOpen(true)
  }

  function getValueError(): string {
    if (value === '') {
      return ''
    }
    if (type === 'PERCENT') {
      const percent = Number(value)
      if (percent <= 0 || percent > 100) {
        return 'Phần trăm từ 1 đến 100'
      }
      return ''
    }
    return checkPrice(value)
  }

  function getLimitError(): string {
    if (usageLimit === '') {
      return ''
    }
    return checkWholeNumber(usageLimit, 1, MAX_USAGE_LIMIT)
  }

  function getEndError(): string {
    if (startAt !== '' && endAt !== '' && endAt <= startAt) {
      return 'Phải sau thời gian bắt đầu'
    }
    return ''
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    const minError = checkMoney(minOrderAmount, 'Đơn tối thiểu', MAX_MONEY)
    const maxError = type === 'PERCENT' ? checkMoney(maxDiscount, 'Giảm tối đa', MAX_MONEY) : ''
    if (getValueError() !== '' || minError !== '' || maxError !== '' || getLimitError() !== '' || getEndError() !== '') {
      setFormError('Hãy sửa các ô đang báo đỏ')
      return
    }
    setFormError('')
    setSaving(true)
    const body = {
      code: code.trim().toUpperCase(),
      type: type,
      value: Number(value),
      minOrderAmount: Number(minOrderAmount),
      maxDiscount: maxDiscount === '' ? null : Number(maxDiscount),
      startAt: toApiDate(startAt),
      endAt: toApiDate(endAt),
      usageLimit: usageLimit === '' ? null : Number(usageLimit),
      isActive: isActive,
    }
    try {
      if (editingId === null) {
        await createVoucher(body)
        showToast('success', 'Đã tạo mã giảm giá')
      } else {
        await updateVoucher(editingId, body)
        showToast('success', 'Đã cập nhật mã giảm giá')
      }
      setFormOpen(false)
      await loadVouchers(page)
    } catch (err) {
      setFormError(getErrorText(err))
    }
    setSaving(false)
  }

  async function handleDeactivate(voucher: Voucher) {
    if (!window.confirm('Vô hiệu hóa mã ' + voucher.code + '?')) {
      return
    }
    try {
      await deactivateVoucher(voucher.id)
      showToast('success', 'Đã vô hiệu hóa mã')
      await loadVouchers(page)
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Mã giảm giá</h1>
        {canManage && !formOpen && (
          <Button type="button" variant="primary" onClick={openAddForm}>
            Tạo mã mới
          </Button>
        )}
      </div>
      {error !== '' && <Alert type="error" text={error} />}

      {formOpen && (
        <form onSubmit={handleSave} className="notch mb-6 grid gap-4 border border-line bg-card p-4 md:grid-cols-2">
          {formError !== '' && (
            <div className="md:col-span-2">
              <Alert type="error" text={formError} />
            </div>
          )}
          <FormField id="v-code" label="Mã (3-30 ký tự chữ/số/gạch)" value={code} required onChange={(event) => setCode(event.target.value)} />
          <div>
            <label htmlFor="v-type" className="mb-1 block text-sm font-semibold text-ink">
              Loại giảm giá
            </label>
            <select id="v-type" className="input-field" value={type} onChange={(event) => setType(event.target.value as VoucherType)}>
              <option value="PERCENT">Phần trăm (PERCENT)</option>
              <option value="FIXED">Số tiền cố định (FIXED)</option>
            </select>
          </div>
          <FormField id="v-value" label={type === 'PERCENT' ? 'Giá trị (%)' : 'Giá trị (đồng)'} type="number" min="1" value={value} required error={getValueError()} onChange={(event) => setValue(event.target.value)} />
          <FormField id="v-min" label="Đơn tối thiểu (đồng)" type="number" min="0" value={minOrderAmount} required error={checkMoney(minOrderAmount, 'Đơn tối thiểu', MAX_MONEY)} onChange={(event) => setMinOrderAmount(event.target.value)} />
          {type === 'PERCENT' && (
            <FormField id="v-max" label="Giảm tối đa (để trống = không giới hạn)" type="number" min="0" value={maxDiscount} error={checkMoney(maxDiscount, 'Giảm tối đa', MAX_MONEY)} onChange={(event) => setMaxDiscount(event.target.value)} />
          )}
          <FormField id="v-limit" label="Số lượt dùng tối đa (để trống = không giới hạn)" type="number" min="1" value={usageLimit} error={getLimitError()} onChange={(event) => setUsageLimit(event.target.value)} />
          <FormField id="v-start" label="Bắt đầu" type="datetime-local" value={startAt} required onChange={(event) => setStartAt(event.target.value)} />
          <FormField id="v-end" label="Kết thúc" type="datetime-local" value={endAt} required error={getEndError()} onChange={(event) => setEndAt(event.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" className="h-4 w-4 accent-cyan-500" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
            Đang hoạt động
          </label>
          <div className="flex gap-2 md:col-span-2">
            <Button type="submit" disabled={saving}>
              {saving ? 'Đang lưu...' : 'Lưu mã'}
            </Button>
            <Button type="button" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
          </div>
        </form>
      )}

      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && vouchers.length === 0 && <p className="text-muted">Chưa có mã giảm giá nào.</p>}
      {vouchers.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Mã</th>
                <th className="p-3">Giảm</th>
                <th className="p-3">Đơn tối thiểu</th>
                <th className="p-3">Hiệu lực</th>
                <th className="p-3">Đã dùng</th>
                <th className="p-3">Trạng thái</th>
                {canManage && <th className="p-3">Thao tác</th>}
              </tr>
            </thead>
            <tbody>
              {vouchers.map((voucher) => (
                <tr key={voucher.id} className="row-glow border-t border-line even:bg-soft/40">
                  <td className="p-3 font-mono font-semibold">{voucher.code}</td>
                  <td className="p-3">{describeValue(voucher)}</td>
                  <td className="p-3">{formatPrice(voucher.minOrderAmount)}</td>
                  <td className="p-3">
                    {toInputDate(voucher.startAt).replace('T', ' ')} - {toInputDate(voucher.endAt).replace('T', ' ')}
                  </td>
                  <td className="p-3 font-mono">
                    {voucher.usedCount}
                    {voucher.usageLimit !== null ? ' / ' + voucher.usageLimit : ''}
                  </td>
                  <td className="p-3">
                    <span className={'notch-sm inline-block border bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide ' + (voucher.isActive ? 'border-success text-success' : 'border-line-strong text-muted')}>
                      {voucher.isActive ? 'Hoạt động' : 'Đã tắt'}
                    </span>
                  </td>
                  {canManage && (
                    <td className="p-3">
                      <button type="button" onClick={() => openEditForm(voucher)} className="notch-sm mr-1 px-2 py-1 font-semibold text-brand hover:bg-glow/10">
                        Sửa
                      </button>
                      {voucher.isActive && (
                        <button type="button" onClick={() => handleDeactivate(voucher)} className="notch-sm px-2 py-1 font-semibold text-danger hover:bg-danger/10">
                          Vô hiệu hóa
                        </button>
                      )}
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      <Pagination page={page} totalPages={totalPages} onChange={setPage} />
    </div>
  )
}
