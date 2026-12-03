import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { getAdminSettings, updateAdminSettings } from '../../api/settings'
import Alert from '../../components/Alert'
import SaveBar from '../../components/admin/settings/SaveBar'
import SettingsInput from '../../components/admin/settings/SettingsInput'
import SettingsSection from '../../components/admin/settings/SettingsSection'
import { useToast } from '../../context/ToastContext'
import { getErrorText } from '../../utils/errors'
import { checkSettingsForm, EMPTY_SETTINGS_FORM, getMoneyPreview, isSameSettings, toSettingsData, toSettingsForm } from '../../utils/settingsForm'
import type { SettingsForm } from '../../utils/settingsForm'

export default function AdminSettingsPage() {
  const { showToast } = useToast()
  const [form, setForm] = useState<SettingsForm>(EMPTY_SETTINGS_FORM)
  const [saved, setSaved] = useState<SettingsForm>(EMPTY_SETTINGS_FORM)
  const [loading, setLoading] = useState<boolean>(true)
  const [saving, setSaving] = useState<boolean>(false)
  const [error, setError] = useState<string>('')

  useEffect(() => {
    async function loadSettings() {
      try {
        const data = await getAdminSettings()
        setForm(toSettingsForm(data))
        setSaved(toSettingsForm(data))
      } catch (err) {
        setError(getErrorText(err))
      }
      setLoading(false)
    }
    loadSettings()
  }, [])

  function changeField(field: keyof SettingsForm, value: string) {
    setForm((old) => ({ ...old, [field]: value }))
  }

  async function handleSave(event: FormEvent) {
    event.preventDefault()
    const problem = checkSettingsForm(form)
    if (problem !== '') {
      showToast('error', problem)
      return
    }
    setSaving(true)
    try {
      const data = await updateAdminSettings(toSettingsData(form))
      setForm(toSettingsForm(data))
      setSaved(toSettingsForm(data))
      showToast('success', 'Đã lưu cài đặt')
    } catch (err) {
      showToast('error', getErrorText(err))
    }
    setSaving(false)
  }

  if (loading) {
    return <p className="text-muted">Đang tải...</p>
  }

  if (error !== '') {
    return <Alert type="error" text={error} />
  }

  const changed = !isSameSettings(form, saved)

  return (
    <div>
      <h1 className="font-display text-2xl font-bold uppercase tracking-wide text-heading">Cài đặt</h1>
      <p className="mb-4 text-sm text-muted">Thiết lập phí vận chuyển, cảnh báo kho và tài khoản nhận tiền của cửa hàng.</p>
      <form onSubmit={handleSave} noValidate className="space-y-4">
        <div className="rounded-lg border border-line bg-card">
          <SettingsSection title="Vận chuyển" description="Phí giao hàng tính cho đơn đặt trên website.">
            <SettingsInput
              id="s-ship"
              label="Phí vận chuyển"
              helper="Cộng vào đơn hàng chưa đạt mức miễn phí."
              type="number"
              unit="₫"
              value={form.shippingFee}
              preview={getMoneyPreview(form.shippingFee)}
              onChange={(value) => changeField('shippingFee', value)}
            />
            <SettingsInput
              id="s-free"
              label="Miễn phí vận chuyển từ"
              helper="Đơn có tiền hàng từ mức này trở lên không mất phí giao."
              type="number"
              unit="₫"
              value={form.freeShipThreshold}
              preview={getMoneyPreview(form.freeShipThreshold)}
              onChange={(value) => changeField('freeShipThreshold', value)}
            />
          </SettingsSection>

          <SettingsSection title="Kho hàng" description="Mức dùng để cảnh báo hàng sắp hết.">
            <SettingsInput
              id="s-low"
              label="Ngưỡng sắp hết hàng"
              helper="Sản phẩm có tồn kho từ mức này trở xuống được xem là sắp hết."
              type="number"
              unit="sản phẩm"
              value={form.lowStockThreshold}
              onChange={(value) => changeField('lowStockThreshold', value)}
            />
          </SettingsSection>

          <SettingsSection title="Chuyển khoản" description="Tài khoản ngân hàng khách thấy khi thanh toán bằng chuyển khoản.">
            <SettingsInput
              id="s-bank-name"
              label="Ngân hàng"
              helper="Nhập mã ngân hàng viết tắt, ví dụ VCB. Mã này được dùng để tạo mã VietQR."
              value={form.bankName}
              onChange={(value) => changeField('bankName', value)}
            />
            <SettingsInput
              id="s-bank-account"
              label="Số tài khoản"
              helper="Số tài khoản nhận tiền, viết liền không dấu cách."
              value={form.bankAccount}
              onChange={(value) => changeField('bankAccount', value)}
            />
            <SettingsInput
              id="s-bank-owner"
              label="Chủ tài khoản"
              helper="Tên chủ tài khoản hiển thị cho khách để đối chiếu."
              value={form.bankOwner}
              onChange={(value) => changeField('bankOwner', value)}
            />
          </SettingsSection>
        </div>
        {changed && <SaveBar saving={saving} onReset={() => setForm(saved)} />}
      </form>
    </div>
  )
}
