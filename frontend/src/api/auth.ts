import { request } from './client'
import type {
  ChangePassRequest,
  LoginRequest,
  MessageResponse,
  Profile,
  RegisterRequest,
  ResetPassRequest,
  SendOtpRequest,
  UpdateProfileRequest,
} from '../types/auth'

// Đăng nhập: backend set cookie HttpOnly
export function login(data: LoginRequest): Promise<MessageResponse> {
  return request<MessageResponse>('POST', '/api/login', data)
}

// Đăng ký: backend gửi email xác thực
export function register(data: RegisterRequest): Promise<MessageResponse> {
  return request<MessageResponse>('POST', '/api/register', data)
}

// Xác thực email: backend trả redirect nên thường chỉ dùng link trong email
export function verify(token: string): Promise<MessageResponse> {
  return request<MessageResponse>('GET', '/api/verify?token=' + encodeURIComponent(token))
}

// Gửi OTP quên mật khẩu
export function sendOtp(data: SendOtpRequest): Promise<MessageResponse> {
  return request<MessageResponse>('POST', '/api/sendOTP', data)
}

// Đặt lại mật khẩu bằng OTP
export function resetPass(data: ResetPassRequest): Promise<MessageResponse> {
  return request<MessageResponse>('PATCH', '/api/resetPass', data)
}

// Lấy hồ sơ người dùng hiện tại (401 nếu chưa đăng nhập)
export function getProfile(): Promise<Profile> {
  return request<Profile>('GET', '/api/profile')
}

export function updateProfile(data: UpdateProfileRequest): Promise<MessageResponse> {
  return request<MessageResponse>('PATCH', '/api/updateProfile', data)
}

// Đổi mật khẩu: backend trả 204 (không có nội dung)
export function changePass(data: ChangePassRequest): Promise<null> {
  return request<null>('PATCH', '/api/changePass', data)
}

// Lấy clientId Google (rỗng nếu backend chưa cấu hình)
export function getGoogleConfig(): Promise<{ clientId: string }> {
  return request<{ clientId: string }>('GET', '/api/auth/google/config')
}

// Đăng nhập bằng Google: gửi idToken, backend set cookie
export function loginWithGoogle(idToken: string): Promise<MessageResponse> {
  return request<MessageResponse>('POST', '/api/auth/google', { idToken: idToken })
}
