import { ApiError } from '../api/client'

export function getCounterOrderErrorText(error: unknown): string {
  if (!(error instanceof ApiError)) {
    if (error instanceof Error) {
      return error.message
    }
    return 'Có lỗi xảy ra'
  }
  const code = error.code
  if (code === 23000) {
    return 'Đơn phải có ít nhất một dòng hàng.'
  }
  if (code === 23001) {
    return 'Có dòng hàng chưa hợp lệ: kiểm tra tên món, số lượng (lớn hơn 0) và đơn giá (không âm).'
  }
  if (code === 23002) {
    return 'Hãy chọn khách hàng có tài khoản hoặc nhập tên khách vãng lai.'
  }
  if (code === 23003) {
    return 'Không tìm thấy khách hàng đã chọn, hãy tìm lại.'
  }
  if (code === 23004) {
    return 'Phương thức thanh toán chỉ được chọn Tiền mặt, COD hoặc Chuyển khoản.'
  }
  if (code === 23005) {
    return 'Hãy nhập địa chỉ giao hàng hoặc chọn "Khách nhận tại cửa hàng".'
  }
  if (code === 23006) {
    return 'Phí ship và tiền cọc không được âm, tiền cọc không được lớn hơn tổng đơn.'
  }
  if (code === 23007) {
    return 'Chỉ sửa được đơn lên tại quầy.'
  }
  if (code === 23008) {
    return 'Đơn đã hủy hoặc đã giao, không sửa được nữa.'
  }
  if (code === 23009) {
    return 'Đơn đã vào bước lắp ráp hoặc giao hàng, không đổi được tùy chọn lắp ráp.'
  }
  if (code === 22007) {
    return 'Báo giá này đã lên đơn, đã hủy hoặc đã hết hạn nên không lên đơn được.'
  }
  if (code === 4002) {
    return 'Số điện thoại phải gồm 10 chữ số và bắt đầu bằng 0.'
  }
  return error.message
}
