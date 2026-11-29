import { useState } from 'react'
import { changeUserRole, getStaffErrorText } from '../../api/staff'
import { useToast } from '../../context/ToastContext'
import type { AdminUser } from '../../types/admin'
import type { ChangeableRole } from '../../types/staff'

interface UserRoleSelectProps {
  user: AdminUser
  onChanged: () => void
}

export default function UserRoleSelect({ user, onChanged }: UserRoleSelectProps) {
  const { showToast } = useToast()
  const [saving, setSaving] = useState<boolean>(false)

  async function handleChange(newRole: ChangeableRole) {
    if (newRole === user.role) {
      return
    }
    if (!window.confirm('Đổi vai trò của ' + user.email + ' thành ' + newRole + '?')) {
      return
    }
    setSaving(true)
    try {
      await changeUserRole(user.user_id, newRole)
      showToast('success', 'Đã đổi vai trò')
      onChanged()
    } catch (err) {
      showToast('error', getStaffErrorText(err, 'Không đổi được vai trò'))
    }
    setSaving(false)
  }

  return (
    <>
      <label htmlFor={'role-' + user.user_id} className="sr-only">
        Vai trò của {user.email}
      </label>
      <select
        id={'role-' + user.user_id}
        className="input-field max-w-[11rem] py-1 text-sm"
        value={user.role}
        disabled={saving}
        onChange={(event) => handleChange(event.target.value as ChangeableRole)}
      >
        <option value="MEMBER">Khách hàng</option>
        <option value="SALE">Bán hàng</option>
        <option value="TECHNICIAN">Kỹ thuật viên</option>
      </select>
    </>
  )
}
