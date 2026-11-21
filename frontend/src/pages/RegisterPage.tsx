import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { register } from '../api/auth'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import FormField from '../components/FormField'

export default function RegisterPage() {
  const [username, setUsername] = useState<string>('')
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [confirmPassword, setConfirmPassword] = useState<string>('')
  const [errorText, setErrorText] = useState<string>('')
  const [successText, setSuccessText] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setErrorText('')
    setSuccessText('')

    // Kiểm tra mật khẩu nhập lại ngay ở client
    if (password !== confirmPassword) {
      setErrorText('Mật khẩu nhập lại không khớp')
      return
    }

    setSubmitting(true)
    try {
      const result = await register({
        username: username,
        email: email,
        password: password,
        confirmPassword: confirmPassword,
      })
      setSuccessText(result.message)
    } catch (error) {
      if (error instanceof Error) {
        setErrorText(error.message)
      } else {
        setErrorText('Không đăng ký được')
      }
    }
    setSubmitting(false)
  }

  return (
    <AuthCard title="Đăng ký">
      {successText !== '' && <Alert type="success" text={successText} />}
      {errorText !== '' && <Alert type="error" text={errorText} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          id="register-username"
          label="Họ và tên"
          value={username}
          onChange={(event) => setUsername(event.target.value)}
          required
        />
        <FormField
          id="register-email"
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FormField
          id="register-password"
          label="Mật khẩu"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <p className="text-xs text-muted">
          Từ 8-20 ký tự, gồm chữ hoa, chữ thường, số và một ký tự đặc biệt trong @$!%*?&
        </p>
        <FormField
          id="register-confirm"
          label="Nhập lại mật khẩu"
          type="password"
          value={confirmPassword}
          onChange={(event) => setConfirmPassword(event.target.value)}
          required
        />
        <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
          {submitting ? 'Đang gửi...' : 'Đăng ký'}
        </Button>
      </form>
      <p className="mt-4 text-sm">
        Đã có tài khoản?{' '}
        <Link to="/common/login" className="text-info underline">
          Đăng nhập
        </Link>
      </p>
    </AuthCard>
  )
}
