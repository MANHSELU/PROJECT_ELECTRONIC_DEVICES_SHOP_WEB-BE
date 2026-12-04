import { useEffect, useState } from 'react'
import type { FormEvent } from 'react'
import { changePass, updateProfile } from '../api/auth'
import AddressBook from '../components/AddressBook'
import Alert from '../components/Alert'
import Button from '../components/Button'
import FormField from '../components/FormField'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { checkName, checkOptionalPhone } from '../utils/validation'

function getErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Có lỗi xảy ra'
}

export default function ProfilePage() {
  const { user, refreshUser } = useAuth()
  const { showToast } = useToast()

  const [userName, setUserName] = useState<string>('')
  const [phone, setPhone] = useState<string>('')
  const [address, setAddress] = useState<string>('')
  const [profileError, setProfileError] = useState<string>('')

  const [oldPassword, setOldPassword] = useState<string>('')
  const [newPassword, setNewPassword] = useState<string>('')
  const [newPasswordConfirm, setNewPasswordConfirm] = useState<string>('')
  const [passError, setPassError] = useState<string>('')

  useEffect(() => {
    if (user !== null) {
      setUserName(user.userName)
      setPhone(user.phone ?? '')
      setAddress(user.address ?? '')
    }
  }, [user])

  async function handleUpdateProfile(event: FormEvent) {
    event.preventDefault()
    if (checkName(userName, 'Họ tên') !== '' || checkOptionalPhone(phone) !== '') {
      setProfileError('Hãy sửa các ô đang báo đỏ')
      return
    }
    setProfileError('')
    try {
      await updateProfile({ userName: userName, phone: phone, address: address })
      await refreshUser()
      showToast('success', 'Đã cập nhật hồ sơ')
    } catch (error) {
      setProfileError(getErrorText(error))
    }
  }

  async function handleChangePass(event: FormEvent) {
    event.preventDefault()
    setPassError('')
    if (user === null) {
      return
    }
    if (newPassword !== newPasswordConfirm) {
      setPassError('Mật khẩu nhập lại không khớp')
      return
    }
    try {
      await changePass({
        email: user.email,
        oldPassword: oldPassword,
        newPassword: newPassword,
        newPasswordConfirm: newPasswordConfirm,
      })
      showToast('success', 'Đã đổi mật khẩu')
      setOldPassword('')
      setNewPassword('')
      setNewPasswordConfirm('')
    } catch (error) {
      setPassError(getErrorText(error))
    }
  }

  if (user === null) {
    return null
  }

  return (
    <div className="mx-auto max-w-4xl px-4 py-8">
      <h1 className="mb-6 font-display text-2xl font-bold uppercase tracking-wide text-heading md:text-3xl">Hồ sơ của tôi</h1>
      <div className="grid gap-6 md:grid-cols-2">
        <section className="notch border border-line bg-card p-6">
          <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold uppercase tracking-wide text-heading"><span className="h-5 w-1.5 bg-brand-gradient" aria-hidden="true" />Thông tin cá nhân</h2>
          {profileError !== '' && <Alert type="error" text={profileError} />}
          <form onSubmit={handleUpdateProfile} className="space-y-4">
            <FormField id="profile-email" label="Email" value={user.email} disabled readOnly />
            <FormField
              id="profile-name"
              label="Họ và tên"
              value={userName}
              error={checkName(userName, 'Họ tên')}
              onChange={(event) => setUserName(event.target.value)}
              required
            />
            <FormField
              id="profile-phone"
              label="Số điện thoại"
              value={phone}
              error={checkOptionalPhone(phone)}
              onChange={(event) => setPhone(event.target.value)}
            />
            <FormField
              id="profile-address"
              label="Địa chỉ"
              value={address}
              maxLength={255}
              onChange={(event) => setAddress(event.target.value)}
            />
            <Button type="submit" variant="primary">
              Lưu thay đổi
            </Button>
          </form>
        </section>

        <section className="notch border border-line bg-card p-6">
          <h2 className="mb-4 flex items-center gap-3 font-display text-lg font-bold uppercase tracking-wide text-heading"><span className="h-5 w-1.5 bg-brand-gradient" aria-hidden="true" />Đổi mật khẩu</h2>
          {passError !== '' && <Alert type="error" text={passError} />}
          <form onSubmit={handleChangePass} className="space-y-4">
            <FormField
              id="old-password"
              label="Mật khẩu hiện tại"
              type="password"
              value={oldPassword}
              onChange={(event) => setOldPassword(event.target.value)}
              required
            />
            <FormField
              id="new-password"
              label="Mật khẩu mới"
              type="password"
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
              required
            />
            <FormField
              id="new-password-confirm"
              label="Nhập lại mật khẩu mới"
              type="password"
              value={newPasswordConfirm}
              onChange={(event) => setNewPasswordConfirm(event.target.value)}
              required
            />
            <Button type="submit">Đổi mật khẩu</Button>
          </form>
        </section>

        <AddressBook />
      </div>
    </div>
  )
}
