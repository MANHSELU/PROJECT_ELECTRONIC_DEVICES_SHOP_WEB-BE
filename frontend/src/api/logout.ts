import { request } from './client'

// Đăng xuất: backend chưa có /api/logout (AUTH-05), nên lỗi sẽ được bỏ qua
export async function logoutApi(): Promise<void> {
  try {
    await request<null>('POST', '/api/logout')
  } catch (error) {
    // Chưa có endpoint thì bỏ qua, phía client vẫn xóa trạng thái đăng nhập
  }
}
