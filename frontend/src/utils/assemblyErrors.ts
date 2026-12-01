import { ApiError } from '../api/client'

export function getAssemblyErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) {
    if (error instanceof Error) {
      return error.message
    }
    return 'Có lỗi xảy ra'
  }
  if (error.code === 24000) {
    return 'Việc lắp ráp đã đổi trạng thái, hãy tải lại bảng.'
  }
  if (error.code === 24001) {
    return 'Việc này đã có kỹ thuật viên khác nhận.'
  }
  if (error.code === 24002) {
    return 'Bạn không phải người được giao việc này.'
  }
  if (error.code === 24003) {
    return 'Phải nhập ghi chú.'
  }
  if (error.code === 24004) {
    return 'Thông tin báo lỗi không hợp lệ: kiểm tra linh kiện và số lượng.'
  }
  if (error.status === 403) {
    return 'Vai trò của bạn không được thao tác việc lắp ráp.'
  }
  return error.message
}
