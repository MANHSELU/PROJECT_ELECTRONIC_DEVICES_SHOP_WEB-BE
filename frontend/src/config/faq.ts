export interface FaqItem {
  question: string
  answer: string
}

export const HOME_FAQ: FaqItem[] = [
  {
    question: 'Linh kiện mua tại NeonRig được bảo hành như thế nào?',
    answer: 'Tất cả linh kiện đều là hàng chính hãng và được bảo hành theo chính sách của nhà sản xuất, thường từ 12 đến 36 tháng. Bạn chỉ cần giữ hóa đơn hoặc mã đơn hàng, mang hoặc gửi sản phẩm về cửa hàng để được hỗ trợ.',
  },
  {
    question: 'Giao hàng mất bao lâu và phí ship là bao nhiêu?',
    answer: 'Đơn hàng được đóng gói chống sốc và giao trên toàn quốc, từ 1 đến 5 ngày làm việc tùy khu vực. Phí ship và mức đơn được miễn phí giao hàng hiển thị ở mục ưu đãi trên trang chủ và ở bước thanh toán.',
  },
  {
    question: 'Tôi có thể thanh toán bằng những cách nào?',
    answer: 'Bạn có thể chọn thanh toán khi nhận hàng (COD), chuyển khoản ngân hàng hoặc thanh toán trực tuyến qua VNPay ở bước thanh toán.',
  },
  {
    question: 'Chính sách đổi trả ra sao?',
    answer: 'Sản phẩm lỗi do nhà sản xuất được đổi mới trong thời gian quy định. Sản phẩm cần còn đầy đủ hộp, phụ kiện và không có dấu hiệu va đập hay can thiệp phần cứng. Chi tiết xem ở trang chính sách đổi trả.',
  },
  {
    question: 'Làm sao biết các linh kiện có tương thích với nhau không?',
    answer: 'Bạn nên kiểm tra socket CPU với mainboard, loại RAM (DDR4 hay DDR5), công suất nguồn và kích thước card đồ họa so với case. Nếu chưa chắc, hãy nhắn tin cho shop để được kỹ thuật viên kiểm tra cấu hình miễn phí.',
  },
  {
    question: 'Tôi theo dõi đơn hàng ở đâu?',
    answer: 'Sau khi đăng nhập, bạn vào mục Đơn hàng để xem trạng thái từng đơn. Mỗi khi đơn được xác nhận, giao đi hoặc hoàn tất, bạn sẽ nhận được thông báo trên website.',
  },
]
