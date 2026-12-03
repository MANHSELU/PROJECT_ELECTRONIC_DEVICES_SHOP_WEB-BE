export const WARRANTY_STATUSES: string[] = ['RECEIVED', 'CHECKING', 'SENT_TO_VENDOR', 'DONE', 'RETURNED', 'REJECTED']

export function getWarrantyStatusLabel(status: string): string {
  if (status === 'RECEIVED') {
    return 'Đã tiếp nhận'
  }
  if (status === 'CHECKING') {
    return 'Đang kiểm tra'
  }
  if (status === 'SENT_TO_VENDOR') {
    return 'Đã gửi hãng'
  }
  if (status === 'DONE') {
    return 'Đã xử lý xong'
  }
  if (status === 'RETURNED') {
    return 'Đã trả khách'
  }
  if (status === 'REJECTED') {
    return 'Từ chối bảo hành'
  }
  return status
}

export function getWarrantyStatusClass(status: string): string {
  if (status === 'RECEIVED') {
    return 'border-warning text-warning'
  }
  if (status === 'CHECKING' || status === 'SENT_TO_VENDOR') {
    return 'border-info text-info'
  }
  if (status === 'DONE' || status === 'RETURNED') {
    return 'border-success text-success'
  }
  if (status === 'REJECTED') {
    return 'border-danger text-danger'
  }
  return 'border-line-strong text-muted'
}

export function getResolutionLabel(resolution: string | null): string {
  if (resolution === 'REPAIRED') {
    return 'Sửa chữa'
  }
  if (resolution === 'REPLACED_FROM_VENDOR') {
    return 'Hãng đổi mới'
  }
  if (resolution === 'REPLACED_FROM_STOCK') {
    return 'Đổi hàng có sẵn trong kho'
  }
  if (resolution === 'REFUNDED') {
    return 'Hoàn tiền'
  }
  return ''
}

export function getWarrantyBadgeText(inWarranty: boolean | null): string {
  if (inWarranty === true) {
    return 'Còn hạn'
  }
  if (inWarranty === false) {
    return 'Hết hạn'
  }
  return 'Không rõ hạn'
}

export function getWarrantyBadgeClass(inWarranty: boolean | null): string {
  if (inWarranty === true) {
    return 'border-success text-success'
  }
  if (inWarranty === false) {
    return 'border-danger text-danger'
  }
  return 'border-line-strong text-muted'
}

export function getNextWarrantyStatuses(status: string, role: string): string[] {
  if (role === 'ADMIN') {
    return []
  }
  const isTechnician = role === 'TECHNICIAN'
  if (status === 'RECEIVED') {
    if (isTechnician) {
      return ['CHECKING']
    }
    return ['CHECKING', 'REJECTED']
  }
  if (status === 'CHECKING') {
    if (isTechnician) {
      return ['DONE', 'REJECTED']
    }
    return ['SENT_TO_VENDOR', 'DONE', 'REJECTED']
  }
  if (isTechnician) {
    return []
  }
  if (status === 'SENT_TO_VENDOR') {
    return ['DONE']
  }
  if (status === 'DONE' || status === 'REJECTED') {
    return ['RETURNED']
  }
  return []
}

export function getActionLabel(status: string): string {
  if (status === 'CHECKING') {
    return 'Bắt đầu kiểm tra'
  }
  if (status === 'SENT_TO_VENDOR') {
    return 'Gửi hãng'
  }
  if (status === 'DONE') {
    return 'Xử lý xong'
  }
  if (status === 'RETURNED') {
    return 'Trả khách'
  }
  if (status === 'REJECTED') {
    return 'Từ chối bảo hành'
  }
  return status
}
