import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getAdminSettings, updateAdminSettings } from '../../api/settings'
import Alert from '../../components/Alert'
import Button from '../../components/Button'
import FormField from '../../components/FormField'
import { useToast } from '../../context/ToastContext'
import { getErrorText } from '../../utils/errors'

export default function AdminSettingsPage() {
  const { showToast } = useToast()
  const [shippingFee, setShippingFee] = useState<string>('')
  const [freeShipThreshold, setFreeShipThreshold] = useState<string>('')
  const [lowStockThreshold, setLowStockThreshold] = useState<string>('')
  const [bankName, setBankName] = useState<string>('')
  const [bankAccount, setBankAccount] = useState<string>('')
  const [bankOwner, setBankOwner] = useState<string>('')
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    getAdminSettings()
      .then((data) => {
        setShippingFee(String(data.shippingFee))
        setFreeShipThreshold(String(data.freeShipThreshold))
        setLowStockThreshold(String(data.lowStockThreshold))
        setBankName(data.bank.name)
        setBankAccount(data.bank.account)
        setBankOwner(data.bank.owner)
        setLoading(false)
      })
      .catch((err) => {
        setError(getErrorText(err))
        setLoading(false)
      })
  }, [])

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSaving(true)
    try {
      await updateAdminSettings({
        shippingFee: Number(shippingFee),
        freeShipThreshold: Number(freeShipThreshold),
        lowStockThreshold: Number(lowStockThreshold),
        bank: { name: bankName, account: bankAccount, owner: bankOwner },
      })
      showToast('success', 'Đã lưu cài đặt')
    } catch (err) {
      setError(getErrorText(err))
    }
    setSaving(false)
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }

  return (
    <div className="max-w-xl">
      <h1 className="mb-4 font-display text-2xl font-bold uppercase tracking-wide text-heading">Cài đặt cửa hàng</h1>
      {error !== '' && <Alert type="error" text={error} />}
      <form onSubmit={handleSave} className="space-y-4">
        <section className="notch space-y-4 border border-line bg-card p-4">
          <h2 className="font-display font-bold uppercase tracking-wide text-heading">Vận chuyển và kho</h2>
          <FormField id="s-ship" label="Phí vận chuyển (đồng)" type="number" min="0" value={shippingFee} required onChange={(event) => setShippingFee(event.target.value)} />
          <FormField id="s-free" label="Miễn phí ship từ (đồng)" type="number" min="0" value={freeShipThreshold} required onChange={(event) => setFreeShipThreshold(event.target.value)} />
          <FormField id="s-low" label="Ngưỡng sắp hết hàng" type="number" min="0" value={lowStockThreshold} required onChange={(event) => setLowStockThreshold(event.target.value)} />
        </section>

        <section className="notch space-y-4 border border-line bg-card p-4">
          <h2 className="font-display font-bold uppercase tracking-wide text-heading">Tài khoản ngân hàng nhận chuyển khoản</h2>
          <FormField id="s-bank-name" label="Tên ngân hàng" value={bankName} onChange={(event) => setBankName(event.target.value)} />
          <FormField id="s-bank-account" label="Số tài khoản" value={bankAccount} onChange={(event) => setBankAccount(event.target.value)} />
          <FormField id="s-bank-owner" label="Chủ tài khoản" value={bankOwner} onChange={(event) => setBankOwner(event.target.value)} />
        </section>

        <Button type="submit" variant="primary" disabled={saving}>
          {saving ? 'Đang lưu...' : 'Lưu cài đặt'}
        </Button>
      </form>
    </div>
  )
}
