// Kiểu dữ liệu cho các API đăng nhập / hồ sơ (khớp DTO của backend)

export interface LoginRequest {
  email: string
  password: string
}

export interface RegisterRequest {
  username: string
  email: string
  password: string
  confirmPassword: string
}

export interface SendOtpRequest {
  email: string
}

export interface ResetPassRequest {
  email: string
  otp: string
  newPass: string
  confirmNewPass: string
}

export interface ChangePassRequest {
  email: string
  oldPassword: string
  newPassword: string
  newPasswordConfirm: string
}

export interface UpdateProfileRequest {
  userName: string
  phone: string
  address: string
}

export interface Profile {
  email: string
  userName: string
  role: string
  address: string | null
  phone: string | null
}

// Lỗi chung của backend: { "message": "..." }
export interface MessageResponse {
  message: string
}
