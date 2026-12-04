import { useState } from 'react'
import type { FormEvent } from 'react'
import { createStaff, getStaffErrorText } from '../../api/staff'
import Alert from '../Alert'
import Button from '../Button'
import FormField from '../FormField'
import type { StaffRole } from '../../types/staff'
import { checkEmail, checkName } from '../../utils/validation'

interface CreateStaffFormProps {
  onCreated: () => void
  onCancel: () => void
}

function checkPassword(password: string): boolean {
  if (password.length < 8) {
    return false
  }
  let hasUpper = false
  let hasLower = false
  let hasDigit = false
  let hasSpecial = false
  for (let i = 0; i < password.length; i++) {
    const c = password[i]
    if (c >= 'A' && c <= 'Z') {
      hasUpper = true
    } else if (c >= 'a' && c <= 'z') {
      hasLower = true
    } else if (c >= '0' && c <= '9') {
      hasDigit = true
    } else if (c.trim() !== '') {
      hasSpecial = true
    }
  }
  return hasUpper && hasLower && hasDigit && hasSpecial
}

export default function CreateStaffForm({ onCreated, onCancel }: CreateStaffFormProps) {
  const [name, setName] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [role, setRole] = useState<StaffRole>('SALE')
  const [error, setError] = useState<string>('')
  const [saving, setSaving] = useState<boolean>(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    const nameProblem = checkName(name, 'Họ tên')
    if (nameProblem !== '') {
      setError(nameProblem)
      return
    }
    if (checkEmail(email) !== '') {
      setError(checkEmail(email))
      return
    }
    if (!checkPassword(password)) {
      setError('Mật khẩu tối thiểu 8 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt')
      return
    }
    setSaving(true)
    try {
      await createStaff({ name: name.trim(), email: email.trim(), password: password, role: role })
      setError('')
      setName('')
      setEmail('')
      setPassword('')
      onCreated()
    } catch (err) {
      setError(getStaffErrorText(err, 'Không tạo được nhân viên'))
    }
    setSaving(false)
  }

  return (
    <form onSubmit={handleSubmit} className="notch mb-6 grid gap-4 border border-line bg-card p-4 md:grid-cols-2">
      <h2 className="font-display text-lg font-bold uppercase tracking-wide text-heading md:col-span-2">Tạo nhân viên</h2>
      {error !== '' && (
        <div className="md:col-span-2">
          <Alert type="error" text={error} />
        </div>
      )}
      <FormField id="staff-name" label="Họ tên" value={name} error={name === '' ? '' : checkName(name, 'Họ tên')} onChange={(event) => setName(event.target.value)} />
      <FormField id="staff-email" label="Email" type="email" value={email} error={email === '' ? '' : checkEmail(email)} onChange={(event) => setEmail(event.target.value)} />
      <FormField
        id="staff-password"
        label="Mật khẩu"
        type="password"
        autoComplete="new-password"
        value={password}
        onChange={(event) => setPassword(event.target.value)}
      />
      <div>
        <label htmlFor="staff-role" className="mb-1 block font-display text-sm font-semibold uppercase tracking-wide text-heading">
          Vai trò
        </label>
        <select id="staff-role" className="input-field" value={role} onChange={(event) => setRole(event.target.value as StaffRole)}>
          <option value="SALE">Nhân viên bán hàng (SALE)</option>
          <option value="TECHNICIAN">Kỹ thuật viên (TECHNICIAN)</option>
        </select>
      </div>
      <p className="text-xs text-muted md:col-span-2">Mật khẩu tối thiểu 8 ký tự, có chữ hoa, chữ thường, chữ số và ký tự đặc biệt.</p>
      <div className="flex gap-2 md:col-span-2">
        <Button type="submit" disabled={saving}>
          {saving ? 'Đang tạo...' : 'Tạo tài khoản'}
        </Button>
        <Button type="button" onClick={onCancel}>
          Hủy
        </Button>
      </div>
    </form>
  )
}
