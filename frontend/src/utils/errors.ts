import { useNavigate } from 'react-router-dom'
import { ApiError } from '../api/client'

// Lấy câu thông báo lỗi thân thiện từ backend
export function getErrorText(error: unknown): string {
  if (error instanceof Error) {
    return error.message
  }
  return 'Có lỗi xảy ra'
}

// Hook: lỗi 401 thì chuyển sang trang đăng nhập, trả về true nếu đã chuyển
export function useRedirectOn401(): (error: unknown) => boolean {
  const navigate = useNavigate()
  function check(error: unknown): boolean {
    if (error instanceof ApiError && error.status === 401) {
      navigate('/common/login')
      return true
    }
    return false
  }
  return check
}
