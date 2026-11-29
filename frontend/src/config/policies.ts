export interface PolicySection {
  heading: string
  paragraphs: string[]
}

export interface Policy {
  slug: string
  title: string
  sections: PolicySection[]
}

export const POLICIES: Policy[] = [
  {
    slug: 'gioi-thieu',
    title: 'Giới thiệu NeonRig',
    sections: [
      {
        heading: 'Chúng tôi là ai',
        paragraphs: [
          'NeonRig là cửa hàng chuyên linh kiện PC chính hãng: CPU, card đồ họa, RAM, mainboard, ổ cứng SSD, nguồn, vỏ case và tản nhiệt.',
          'Chúng tôi giúp bạn chọn đúng linh kiện theo nhu cầu chơi game, làm đồ họa hay làm việc văn phòng, với thông số rõ ràng và giá minh bạch.',
        ],
      },
      {
        heading: 'Cam kết',
        paragraphs: [
          'Sản phẩm chính hãng, có hóa đơn và bảo hành theo nhà sản xuất.',
          'Tư vấn kỹ thuật miễn phí trước và sau khi mua, hỗ trợ lắp ráp và kiểm tra tương thích.',
        ],
      },
    ],
  },
  {
    slug: 'van-chuyen',
    title: 'Chính sách vận chuyển',
    sections: [
      {
        heading: 'Phí vận chuyển',
        paragraphs: [
          'Phí giao hàng đồng giá {shippingFee} cho mỗi đơn.',
          'Miễn phí giao hàng cho đơn từ {freeShipThreshold} (tính trên tiền hàng, trước khi trừ mã giảm giá).',
        ],
      },
      {
        heading: 'Thời gian giao hàng',
        paragraphs: [
          'Nội thành: 1 đến 2 ngày làm việc. Các tỉnh khác: 2 đến 5 ngày làm việc.',
          'Bạn theo dõi trạng thái và mã vận đơn trong mục Đơn hàng sau khi đơn được giao cho đơn vị vận chuyển.',
        ],
      },
    ],
  },
  {
    slug: 'bao-hanh',
    title: 'Chính sách bảo hành',
    sections: [
      {
        heading: 'Thời hạn bảo hành',
        paragraphs: [
          'Linh kiện được bảo hành theo thời hạn của nhà sản xuất, thường từ 12 đến 36 tháng tùy sản phẩm.',
          'Thời hạn bảo hành tính từ ngày bạn nhận hàng.',
        ],
      },
      {
        heading: 'Điều kiện bảo hành',
        paragraphs: [
          'Sản phẩm còn tem bảo hành, không bị tác động vật lý, cháy nổ hoặc vào nước.',
          'Mang sản phẩm đến cửa hàng hoặc liên hệ hotline để được hướng dẫn gửi bảo hành.',
        ],
      },
    ],
  },
  {
    slug: 'doi-tra',
    title: 'Chính sách đổi trả',
    sections: [
      {
        heading: 'Đổi trả trong 7 ngày',
        paragraphs: [
          'Đổi sản phẩm mới cùng loại trong 7 ngày nếu sản phẩm lỗi do nhà sản xuất.',
          'Sản phẩm đổi trả cần còn đầy đủ hộp, phụ kiện và quà tặng kèm (nếu có).',
        ],
      },
      {
        heading: 'Trường hợp không áp dụng',
        paragraphs: [
          'Sản phẩm hư hỏng do sử dụng sai cách, rơi vỡ hoặc tự ý sửa chữa.',
          'Khách đổi ý sau khi đã kích hoạt bản quyền hoặc bóc niêm phong phần mềm.',
        ],
      },
    ],
  },
  {
    slug: 'thanh-toan',
    title: 'Hướng dẫn thanh toán',
    sections: [
      {
        heading: 'Các hình thức thanh toán',
        paragraphs: [
          'Thanh toán khi nhận hàng (COD): trả tiền mặt cho nhân viên giao hàng.',
          'Chuyển khoản ngân hàng: quét mã VietQR ở trang chi tiết đơn, nội dung chuyển khoản là mã đơn hàng.',
          'VNPay: thanh toán trực tuyến bằng thẻ ngân hàng hoặc ứng dụng ngân hàng.',
        ],
      },
      {
        heading: 'Lưu ý',
        paragraphs: [
          'Đơn chuyển khoản chưa thanh toán sau 24 giờ và đơn VNPay chưa thanh toán sau 15 phút sẽ tự động hủy.',
        ],
      },
    ],
  },
  {
    slug: 'bao-mat',
    title: 'Chính sách bảo mật',
    sections: [
      {
        heading: 'Thông tin chúng tôi thu thập',
        paragraphs: [
          'Họ tên, email, số điện thoại và địa chỉ giao hàng để xử lý đơn hàng.',
          'Mật khẩu được mã hóa, nhân viên cửa hàng không xem được.',
        ],
      },
      {
        heading: 'Cách chúng tôi sử dụng',
        paragraphs: [
          'Chỉ dùng thông tin để giao hàng, hỗ trợ và gửi thông báo về đơn hàng của bạn.',
          'Không bán hoặc chia sẻ thông tin cá nhân cho bên thứ ba ngoài đơn vị vận chuyển và cổng thanh toán.',
        ],
      },
    ],
  },
]

export function findPolicy(slug: string): Policy | null {
  for (const policy of POLICIES) {
    if (policy.slug === slug) {
      return policy
    }
  }
  return null
}
