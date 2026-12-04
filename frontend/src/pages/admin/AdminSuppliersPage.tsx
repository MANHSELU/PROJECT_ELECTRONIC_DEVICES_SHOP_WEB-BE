import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { createSupplier, getSuppliers, setSupplierActive, updateSupplier } from '../../api/suppliers'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import ExcelImportButtons from '../../components/admin/ExcelImportButtons'
import { useToast } from '../../context/ToastContext'
import type { Supplier } from '../../types/supplier'
import { getErrorText } from '../../utils/errors'
import { checkOptionalPhone, checkText, MAX_NOTE } from '../../utils/validation'

function textOrEmpty(value: string | null): string {
  if (value === null) {
    return ''
  }
  return value
}

export default function AdminSuppliersPage() {
  const { showToast } = useToast()
  const [suppliers, setSuppliers] = useState<Supplier[]>([])
  const [keyword, setKeyword] = useState<string>('')
  const [searchText, setSearchText] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(true)
  const [error, setError] = useState<string>('')

  const [dialogOpen, setDialogOpen] = useState<boolean>(false)
  const [editingId, setEditingId] = useState<number | null>(null)
  const [name, setName] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [zalo, setZalo] = useState<string>('')
  const [note, setNote] = useState<string>('')
  const [isActive, setIsActive] = useState<boolean>(true)
  const [formError, setFormError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  async function loadSuppliers(searchKeyword: string) {
    setLoading(true)
    try {
      const data = await getSuppliers(searchKeyword, false)
      setSuppliers(data)
      setError('')
    } catch (err) {
      setError(getErrorText(err))
    }
    setLoading(false)
  }

  useEffect(() => {
    loadSuppliers(searchText)
  }, [searchText])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setSearchText(keyword)
  }

  function openAddDialog() {
    setEditingId(null)
    setName('')
    setPhone('')
    setZalo('')
    setNote('')
    setIsActive(true)
    setFormError('')
    setDialogOpen(true)
  }

  function openEditDialog(supplier: Supplier) {
    setEditingId(supplier.id)
    setName(supplier.name)
    setPhone(textOrEmpty(supplier.phone))
    setZalo(textOrEmpty(supplier.zalo))
    setNote(textOrEmpty(supplier.note))
    setIsActive(supplier.isActive)
    setFormError('')
    setDialogOpen(true)
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    if (name.trim() === '') {
      setFormError('Hãy nhập tên nhà cung cấp')
      return
    }
    if (checkText(name, 'Tên', 200) !== '' || checkOptionalPhone(phone) !== '') {
      setFormError('Hãy sửa các ô đang báo đỏ')
      return
    }
    setFormError('')
    setSaving(true)
    const body = {
      name: name.trim(),
      phone: phone.trim(),
      zalo: zalo.trim(),
      note: note.trim(),
      isActive: isActive,
    }
    try {
      if (editingId === null) {
        await createSupplier(body)
        showToast('success', 'Đã thêm nhà cung cấp')
      } else {
        await updateSupplier(editingId, body)
        showToast('success', 'Đã cập nhật nhà cung cấp')
      }
      setDialogOpen(false)
      await loadSuppliers(searchText)
    } catch (err) {
      setFormError(getErrorText(err))
    }
    setSaving(false)
  }

  async function handleToggleActive(supplier: Supplier) {
    let question = 'Ngừng giao dịch với ' + supplier.name + '?'
    if (!supplier.isActive) {
      question = 'Dùng lại nhà cung cấp ' + supplier.name + '?'
    }
    if (!window.confirm(question)) {
      return
    }
    try {
      await setSupplierActive(supplier.id, !supplier.isActive)
      showToast('success', 'Đã đổi trạng thái nhà cung cấp')
      await loadSuppliers(searchText)
    } catch (err) {
      setError(getErrorText(err))
    }
  }

  let dialogTitle = 'Thêm nhà cung cấp'
  if (editingId !== null) {
    dialogTitle = 'Sửa nhà cung cấp'
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Nhà cung cấp</h1>
        <div className="flex flex-wrap gap-2">
          <ExcelImportButtons
            templateUrl="/api/admin/suppliers/import-template"
            importUrl="/api/admin/suppliers/import"
            fileName="mau-nhap-nha-cung-cap.xlsx"
            onImported={() => loadSuppliers(searchText)}
          />
          <Button type="button" variant="primary" onClick={openAddDialog}>
            Thêm nhà cung cấp
          </Button>
        </div>
      </div>

      <form onSubmit={handleSearch} className="mb-4 flex flex-wrap gap-2">
        <input
          type="search"
          className="input-field max-w-sm"
          placeholder="Tìm theo tên, số điện thoại..."
          aria-label="Tìm nhà cung cấp"
          value={keyword}
          onChange={(event) => setKeyword(event.target.value)}
        />
        <Button type="submit">Tìm</Button>
      </form>

      {error !== '' && <Alert type="error" text={error} />}
      {loading && <p className="text-muted">Đang tải...</p>}
      {!loading && suppliers.length === 0 && <p className="text-muted">Chưa có nhà cung cấp nào.</p>}

      {suppliers.length > 0 && (
        <div className="notch max-h-[70vh] overflow-auto border border-line bg-card">
          <table className="w-full text-left text-sm">
            <thead className="sticky top-0 z-10 bg-soft">
              <tr className="font-display text-xs uppercase tracking-wide text-muted">
                <th className="p-3">Tên</th>
                <th className="p-3">Điện thoại</th>
                <th className="p-3">Zalo</th>
                <th className="p-3">Ghi chú</th>
                <th className="p-3">Trạng thái</th>
                <th className="p-3">Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {suppliers.map((supplier) => (
                <tr key={supplier.id} className="row-glow border-t border-line even:bg-soft/40">
                  <td className="p-3 font-semibold text-heading">{supplier.name}</td>
                  <td className="p-3 font-mono">{textOrEmpty(supplier.phone)}</td>
                  <td className="p-3">{textOrEmpty(supplier.zalo)}</td>
                  <td className="max-w-xs p-3 text-muted">{textOrEmpty(supplier.note)}</td>
                  <td className="p-3">
                    {supplier.isActive && (
                      <span className="notch-sm inline-block border border-success bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide text-success">
                        Đang giao dịch
                      </span>
                    )}
                    {!supplier.isActive && (
                      <span className="notch-sm inline-block border border-line-strong bg-soft px-2 py-0.5 font-display text-xs font-semibold tracking-wide text-muted">
                        Ngừng giao dịch
                      </span>
                    )}
                  </td>
                  <td className="whitespace-nowrap p-3">
                    <button type="button" onClick={() => openEditDialog(supplier)} className="notch-sm mr-1 px-2 py-1 font-semibold text-brand hover:bg-glow/10">
                      Sửa
                    </button>
                    <button type="button" onClick={() => handleToggleActive(supplier)} className="notch-sm px-2 py-1 font-semibold text-muted hover:bg-soft">
                      {supplier.isActive ? 'Ngừng' : 'Dùng lại'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {dialogOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4" onClick={() => setDialogOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="supplier-dialog-title"
            className="notch w-full max-w-lg border border-line bg-card p-5 shadow-xl"
            onClick={(event) => event.stopPropagation()}
          >
            <h2 id="supplier-dialog-title" className="mb-4 font-display text-lg font-bold uppercase tracking-wide text-heading">
              {dialogTitle}
            </h2>
            {formError !== '' && <Alert type="error" text={formError} />}
            <form onSubmit={handleSave} className="space-y-4">
              <FormField id="supplier-name" label="Tên nhà cung cấp *" value={name} autoFocus maxLength={200} onChange={(event) => setName(event.target.value)} />
              <div className="grid gap-4 sm:grid-cols-2">
                <FormField id="supplier-phone" label="Điện thoại" value={phone} error={checkOptionalPhone(phone)} onChange={(event) => setPhone(event.target.value)} />
                <FormField id="supplier-zalo" label="Zalo" value={zalo} maxLength={200} onChange={(event) => setZalo(event.target.value)} />
              </div>
              <div>
                <label htmlFor="supplier-note" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
                  Ghi chú
                </label>
                <textarea id="supplier-note" rows={3} className="input-field" maxLength={MAX_NOTE} value={note} onChange={(event) => setNote(event.target.value)} />
              </div>
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" className="h-4 w-4 accent-cyan-500" checked={isActive} onChange={(event) => setIsActive(event.target.checked)} />
                Đang giao dịch
              </label>
              <div className="flex justify-end gap-2">
                <Button type="button" onClick={() => setDialogOpen(false)}>
                  Đóng
                </Button>
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Đang lưu...' : 'Lưu'}
                </Button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
