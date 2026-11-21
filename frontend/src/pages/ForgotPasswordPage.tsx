import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { resetPass, sendOtp } from '../api/auth'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import FormField from '../components/FormField'
import { useToast } from '../context/ToastContext'

// Bước 1: nhập email để nhận OTP. Bước 2: nhập OTP và mật khẩu mới
export default function ForgotPasswordPage() {
  const [step, setStep] = useState<number>(1)
  const [email, setEmail] = useState<string>('')
  const [otp, setOtp] = useState<string>('')
  const [newPass, setNewPass] = useState<string>('')
  const [confirmNewPass, setConfirmNewPass] = useState<string>('')
  const [errorText, setErrorText] = useState<string>('')
  const [infoText, setInfoText] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)
  const navigate = useNavigate()
  const { showToast } = useToast()

  function getErrorText(error: unknown): string {
    if (error instanceof Error) {
      return error.message
    }
    return 'Có lỗi xảy ra'
  }

  // Bước 1: gửi OTP về email
  async function handleSendOtp(event: FormEvent) {
    event.preventDefault()
    setErrorText('')
    setSubmitting(true)
    try {
      await sendOtp({ email: email })
      setInfoText('Đã gửi mã OTP tới email. Mã có hiệu lực 2 phút.')
      setStep(2)
    } catch (error) {
      setErrorText(getErrorText(error))
    }
    setSubmitting(false)
  }

  // Bước 2: đặt lại mật khẩu
  async function handleReset(event: FormEvent) {
    event.preventDefault()
    setErrorText('')
    if (newPass !== confirmNewPass) {
      setErrorText('Mật khẩu nhập lại không khớp')
      return
    }
    setSubmitting(true)
    try {
      await resetPass({
        email: email,
        otp: otp,
        newPass: newPass,
        confirmNewPass: confirmNewPass,
      })
      showToast('success', 'Đổi mật khẩu thành công, hãy đăng nhập lại')
      navigate('/common/login')
    } catch (error) {
      setErrorText(getErrorText(error))
    }
    setSubmitting(false)
  }

  return (
    <AuthCard title="Quên mật khẩu">
      {infoText !== '' && <Alert type="success" text={infoText} />}
      {errorText !== '' && <Alert type="error" text={errorText} />}

      {step === 1 && (
        <form onSubmit={handleSendOtp} className="space-y-4">
          <FormField
            id="forgot-email"
            label="Email đã đăng ký"
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            required
          />
          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Đang gửi...' : 'Gửi mã OTP'}
          </Button>
        </form>
      )}

      {step === 2 && (
        <form onSubmit={handleReset} className="space-y-4">
          <FormField
            id="reset-otp"
            label="Mã OTP (6 số)"
            value={otp}
            onChange={(event) => setOtp(event.target.value)}
            inputMode="numeric"
            required
          />
          <FormField
            id="reset-new-pass"
            label="Mật khẩu mới"
            type="password"
            value={newPass}
            onChange={(event) => setNewPass(event.target.value)}
            required
          />
          <FormField
            id="reset-confirm-pass"
            label="Nhập lại mật khẩu mới"
            type="password"
            value={confirmNewPass}
            onChange={(event) => setConfirmNewPass(event.target.value)}
            required
          />
          <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
            {submitting ? 'Đang đổi...' : 'Đổi mật khẩu'}
          </Button>
          <Button type="button" className="w-full" onClick={() => setStep(1)}>
            Gửi lại mã OTP
          </Button>
        </form>
      )}

      <p className="mt-4 text-sm">
        <Link to="/common/login" className="text-info underline">
          Quay lại đăng nhập
        </Link>
      </p>
    </AuthCard>
  )
}
