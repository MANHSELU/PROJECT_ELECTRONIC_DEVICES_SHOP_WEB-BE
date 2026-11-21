import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { login } from '../api/auth'
import Alert from '../components/Alert'
import AuthCard from '../components/AuthCard'
import Button from '../components/Button'
import FormField from '../components/FormField'
import GoogleLoginButton from '../components/GoogleLoginButton'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'

export default function LoginPage() {
  const [email, setEmail] = useState<string>('')
  const [password, setPassword] = useState<string>('')
  const [errorText, setErrorText] = useState<string>('')
  const [submitting, setSubmitting] = useState<boolean>(false)
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const { showToast } = useToast()

  const verified = searchParams.get('verified') === 'true'

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setErrorText('')
    setSubmitting(true)
    try {
      await login({ email: email, password: password })
      await refreshUser()
      showToast('success', 'Đăng nhập thành công')
      navigate('/')
    } catch (error) {
      if (error instanceof Error) {
        setErrorText(error.message)
      } else {
        setErrorText('Không đăng nhập được')
      }
    }
    setSubmitting(false)
  }

  return (
    <AuthCard title="Đăng nhập">
      {verified && <Alert type="success" text="Email đã được xác thực. Bạn có thể đăng nhập." />}
      {errorText !== '' && <Alert type="error" text={errorText} />}
      <form onSubmit={handleSubmit} className="space-y-4">
        <FormField
          id="login-email"
          label="Email"
          type="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          required
        />
        <FormField
          id="login-password"
          label="Mật khẩu"
          type="password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          required
        />
        <Button type="submit" variant="primary" className="w-full" disabled={submitting}>
          {submitting ? 'Đang đăng nhập...' : 'Đăng nhập'}
        </Button>
      </form>
      <GoogleLoginButton onError={setErrorText} />
      <div className="mt-4 flex justify-between text-sm">
        <Link to="/forgot-password" className="text-accent underline hover:text-accent-hover">
          Quên mật khẩu?
        </Link>
        <Link to="/register" className="text-accent underline hover:text-accent-hover">
          Tạo tài khoản
        </Link>
      </div>
    </AuthCard>
  )
}
