import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createAddress, deleteAddress, getAddresses, setDefaultAddress, updateAddress } from '../api/addresses'
import { useToast } from '../context/ToastContext'
import type { Address } from '../types/extras'
import { getErrorText } from '../utils/errors'
import Alert from './Alert'
import Button from './Button'
import FormField from './FormField'

// Sổ địa chỉ trong trang hồ sơ: xem, thêm, sửa, xóa, đặt mặc định
export default function AddressBook() {
  const { showToast } = useToast()
  const [addresses, setAddresses] = useState<Address[]>([])
  const [error, setError] = useState<string>('')

  // Form dùng chung cho thêm / sửa (editingId = null nghĩa là thêm mới)
  const [formOpen, setFormOpen] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [receiverName, setReceiverName] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [addressLine, setAddressLine] = useState<string>('')
  const [isDefault, setIsDefault] = useState<boolean>(false)
  const [formError, setFormError] = useState<string>('')

  // Tải danh sách địa chỉ
  async function loadAddresses() {
    try {
      const data = await getAddresses()
      setAddresses(data)
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  useEffect(() => {
    loadAddresses()
  }, [])

  function openAddForm() {
    setEditingId(null)
    setReceiverName('')
    setPhone('')
    setAddressLine('')
    setIsDefault(false)
    setFormError('')
    setFormOpen(true)
  }

  function openEditForm(address: Address) {
    setEditingId(address.id)
    setReceiverName(address.receiverName)
    setPhone(address.phone)
    setAddressLine(address.addressLine)
    setIsDefault(address.isDefault)
    setFormError('')
    setFormOpen(true)
  }

  // Lưu địa chỉ (thêm hoặc sửa)
  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setFormError('')
    const body = { receiverName: receiverName, phone: phone, addressLine: addressLine, isDefault: isDefault }
    try {
      if (editingId === null) {
        await createAddress(body)
        showToast('success', 'Đã thêm địa chỉ')
      } else {
        await updateAddress(editingId, body)
        showToast('success', 'Đã cập nhật địa chỉ')
      }
      setFormOpen(false)
      await loadAddresses()
    } catch (err) {
      setFormError(getErrorText(err))
    }
  }

  // Xóa địa chỉ sau khi xác nhận
  async function handleDelete(address: Address) {
    if (!window.confirm('Xóa địa chỉ của ' + address.receiverName + '?')) {
      return
    }
    try {
      await deleteAddress(address.id)
      showToast('success', 'Đã xóa địa chỉ')
      await loadAddresses()
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  // Đặt địa chỉ mặc định
  async function handleSetDefault(address: Address) {
    try {
      await setDefaultAddress(address.id)
      showToast('success', 'Đã đặt làm địa chỉ mặc định')
      await loadAddresses()
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  return (
    <section className="rounded-lg border border-slate-200 bg-white p-6 md:col-span-2">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-lg font-semibold">Sổ địa chỉ</h2>
        {!formOpen && (
          <Button type="button" onClick={openAddForm}>
            Thêm địa chỉ
          </Button>
        )}
      </div>
      {error !== '' && <Alert type="error" text={error} />}

      {formOpen && (
        <form onSubmit={handleSave} className="mb-4 space-y-3 rounded border border-slate-200 p-4">
          {formError !== '' && <Alert type="error" text={formError} />}
          <FormField id="addr-name" label="Họ tên người nhận" value={receiverName} required onChange={(event) => setReceiverName(event.target.value)} />
          <FormField id="addr-phone" label="Số điện thoại (10 số, bắt đầu bằng 0)" value={phone} required onChange={(event) => setPhone(event.target.value)} />
          <FormField id="addr-line" label="Địa chỉ" value={addressLine} required onChange={(event) => setAddressLine(event.target.value)} />
          <label className="flex items-center gap-2 text-sm">
            <input type="checkbox" checked={isDefault} onChange={(event) => setIsDefault(event.target.checked)} />
            Đặt làm địa chỉ mặc định
          </label>
          <div className="flex gap-2">
            <Button type="submit">Lưu địa chỉ</Button>
            <Button type="button" onClick={() => setFormOpen(false)}>
              Hủy
            </Button>
          </div>
        </form>
      )}

      {addresses.length === 0 && <p className="text-sm text-muted">Bạn chưa có địa chỉ nào.</p>}
      <ul className="space-y-3">
        {addresses.map((address) => (
          <li key={address.id} className="rounded border border-slate-200 p-3 text-sm">
            <p className="font-semibold">
              {address.receiverName} - <span className="font-mono">{address.phone}</span>
              {address.isDefault && <span className="ml-2 rounded border border-navy px-2 py-0.5 text-xs text-navy">Mặc định</span>}
            </p>
            <p className="text-muted">{address.addressLine}</p>
            <div className="mt-2 flex flex-wrap gap-3">
              <button type="button" onClick={() => openEditForm(address)} className="text-info underline">
                Sửa
              </button>
              {!address.isDefault && (
                <button type="button" onClick={() => handleSetDefault(address)} className="text-info underline">
                  Đặt mặc định
                </button>
              )}
              <button type="button" onClick={() => handleDelete(address)} className="text-danger underline">
                Xóa
              </button>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
