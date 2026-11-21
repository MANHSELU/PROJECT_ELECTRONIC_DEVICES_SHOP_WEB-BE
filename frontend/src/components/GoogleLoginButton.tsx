import { useEffect, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { getGoogleConfig, loginWithGoogle } from '../api/auth'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { getCurrentTheme } from '../utils/theme'

// Khai báo tối thiểu cho thư viện Google Identity Services (nạp bằng thẻ script)
interface GoogleCredentialResponse {
  credential: string
}

interface GoogleIdApi {
  initialize: (options: { client_id: string; callback: (response: GoogleCredentialResponse) => void }) => void
  renderButton: (element: HTMLElement, options: { theme: string; size: string; text: string; width: number }) => void
}

declare global {
  interface Window {
    google?: { accounts: { id: GoogleIdApi } }
  }
}

const GSI_URL = 'https://accounts.google.com/gsi/client'

// Nút "Đăng nhập bằng Google": chỉ hiện khi backend có clientId
export default function GoogleLoginButton({ onError }: { onError: (text: string) => void }) {
  const [clientId, setClientId] = useState<string>('')
  const buttonRef = useRef<HTMLDivElement>(null)
  const navigate = useNavigate()
  const { refreshUser } = useAuth()
  const { showToast } = useToast()

  // Bước 1: hỏi backend xem đã cấu hình Google chưa, lỗi thì không hiện gì
  useEffect(() => {
    async function loadConfig() {
      try {
        const config = await getGoogleConfig()
        if (config && config.clientId) {
          setClientId(config.clientId)
        }
      } catch (error) {
        setClientId('')
      }
    }
    loadConfig()
  }, [])

  // Bước 2: có clientId thì nạp thư viện Google rồi vẽ nút chính thức
  useEffect(() => {
    if (clientId === '') {
      return
    }

    async function handleCredential(response: GoogleCredentialResponse) {
      try {
        await loginWithGoogle(response.credential)
        await refreshUser()
        showToast('success', 'Đăng nhập thành công')
        navigate('/')
      } catch (error) {
        if (error instanceof Error) {
          onError(error.message)
        } else {
          onError('Không đăng nhập được bằng Google')
        }
      }
    }

    function renderButton() {
      if (!window.google || !buttonRef.current) {
        return
      }
      window.google.accounts.id.initialize({ client_id: clientId, callback: handleCredential })
      let googleTheme = 'outline'
      if (getCurrentTheme() === 'dark') {
        googleTheme = 'filled_black'
      }
      window.google.accounts.id.renderButton(buttonRef.current, {
        theme: googleTheme,
        size: 'large',
        text: 'signin_with',
        width: 320,
      })
    }

    // Đã nạp script trước đó thì dùng lại
    if (window.google) {
      renderButton()
      return
    }
    const script = document.createElement('script')
    script.src = GSI_URL
    script.async = true
    script.onload = renderButton
    script.onerror = () => onError('Không tải được Google, vui lòng thử lại sau')
    document.head.appendChild(script)
  }, [clientId])

  if (clientId === '') {
    return null
  }

  return (
    <div className="mt-4 border-t border-line pt-4">
      <p className="mb-2 text-center text-sm text-muted">Hoặc đăng nhập bằng Google</p>
      <div ref={buttonRef} className="flex justify-center" aria-label="Đăng nhập bằng Google"></div>
    </div>
  )
}
