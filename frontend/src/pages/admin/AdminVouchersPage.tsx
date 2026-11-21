import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createVoucher, deactivateVoucher, getAdminVouchers, updateVoucher } from '../../api/vouchers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import Pagination from '../../components/admin/Pagination'
import { useToast } from '../../context/ToastContext'
import type { Voucher, VoucherType } from '../../types/extras'
import { formatPrice } from '../../utils/formatPrice'
import { getErrorText } from '../../utils/errors'

const PAGE_SIZE = 10

// Cắt chuỗi ngày giờ của backend về dạng YYYY-MM-DDTHH:mm cho ô datetime-local
function toInputDate(value: string): string {
  if (!value) {
    return ''
  }
  return value.slice(0, 16)
}

// Ô datetime-local thiếu giây, thêm :00 trước khi gửi
function toApiDate(value: string): string {
  return value + ':00'
}

// Mô tả giá trị giảm: 10% hoặc 50.000 đ
function describeValue(voucher: Voucher): string {
  if (voucher.type === 'PERCENT') {
    return voucher.value + '%'
  }
  return formatPrice(voucher.value)
}

export default function AdminVouchersPage() {
  const { showToast } = useToast()
  const [vouchers, setVouchers] = useState<Voucher[]>([])
  const [page, setPage] = useState<number>(0)
  const [totalPages, setTotalPages] = useState<number>(0)
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  // Form dùng chung cho thêm / sửa (editingId = null nghĩa là thêm mới)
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

  // Tải một trang danh sách mã giảm giá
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

  // Lưu mã giảm giá (thêm hoặc sửa)
  async function handleSave(event: FormEvent) {
    event.preventDefault()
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

  // Vô hiệu hóa mã (backend đặt isActive = false)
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
      <div className="mb-4 flex items-center justify-between">
        <h1 className="text-2xl font-bold text-navy">Mã giảm giá</h1>
        {!formOpen && (
          <Button type="button" variant="primary" onClick={openAddForm}>
            Tạo mã mới
          </Button>
        )}
      </div>
      {error !== '' && <Alert type="error" text={error} />}

      {formOpen && (
        <form onSubmit={handleSave} className="mb-6 grid gap-4 rounded-lg border border-slate-200 bg-white p-4 md:grid-cols-2">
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
          <FormField id="v-value" label={type === 'PERCENT' ? 'Giá trị (%)' : 'Giá trị (đồng)'} type="number" min="1" value={value} required onChange={(event) => setValue(event.target.value)} />
          <FormField id="v-min" label="Đơn tối thiểu (đồng)" type="number" min="0" value={minOrderAmount} required onChange={(event) => setMinOrderAmount(event.target.value)} />
          {type === 'PERCENT' && (
            <FormField id="v-max" label="Giảm tối đa (để trống = không giới hạn)" type="number" min="0" value={maxDiscount} onChange={(event) => setMaxDiscount(event.target.value)} />
          )}
          <FormField id="v-limit" label="Số lượt dùng tối đa (để trống = không giới hạn)" type="number" min="1" value={usageLimit} onChange={(event) => setUsageLimit(event.target.value)} />
          <FormField id="v-start" label="Bắt đầu" type="datetime-local" value={startAt} required onChange={(event) => setStartAt(event.target.value)} />
          <FormField id="v-end" label="Kết thúc" type="datetime-local" value={endAt} required onChange={(event) => setEndAt(event.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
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
        <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-100">
              <tr>
                <th className="p-2">Mã</th>
                <th className="p-2">Giảm</th>
                <th className="p-2">Đơn tối thiểu</th>
                <th className="p-2">Hiệu lực</th>
                <th className="p-2">Đã dùng</th>
                <th className="p-2">Trạng thái</th>
                <th className="p-2">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {vouchers.map((voucher) => (
                <tr key={voucher.id} className="border-t border-slate-200">
                  <td className="p-2 font-mono font-semibold">{voucher.code}</td>
                  <td className="p-2">{describeValue(voucher)}</td>
                  <td className="p-2">{formatPrice(voucher.minOrderAmount)}</td>
                  <td className="p-2">
                    {toInputDate(voucher.startAt).replace('T', ' ')} - {toInputDate(voucher.endAt).replace('T', ' ')}
                  </td>
                  <td className="p-2 font-mono">
                    {voucher.usedCount}
                    {voucher.usageLimit !== null ? ' / ' + voucher.usageLimit : ''}
                  </td>
                  <td className="p-2">{voucher.isActive ? 'Hoạt động' : 'Đã tắt'}</td>
                  <td className="p-2">
                    <button type="button" onClick={() => openEditForm(voucher)} className="mr-3 text-info underline">
                      Sửa
                    </button>
                    {voucher.isActive && (
                      <button type="button" onClick={() => handleDeactivate(voucher)} className="text-danger underline">
                        Vô hiệu hóa
                      </button>
                    )}
                  </td>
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
