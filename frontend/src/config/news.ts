export interface NewsArticle {
  slug: string
  title: string
  tag: string
  date: string
  excerpt: string
  paragraphs: string[]
}

export const NEWS_TAGS: string[] = ['Hướng dẫn', 'Khuyến mãi', 'Công nghệ', 'Cửa hàng']

export const NEWS_ARTICLES: NewsArticle[] = [
  {
    slug: 'chon-nguon-cho-card-do-hoa',
    title: 'Chọn nguồn bao nhiêu W là đủ cho card đồ họa của bạn?',
    tag: 'Hướng dẫn',
    date: '2026-11-25',
    excerpt: 'Cách tính công suất nguồn theo CPU và card đồ họa, kèm mức dư an toàn nên có.',
    paragraphs: [
      'Nguồn máy tính (PSU) là linh kiện hay bị xem nhẹ nhưng quyết định độ ổn định của cả bộ máy.',
      'Cách tính nhanh: cộng công suất tối đa của CPU và card đồ họa, thêm khoảng 100W cho mainboard, RAM, ổ cứng và quạt, rồi nhân với 1,3 để có mức dư an toàn.',
      'Nên chọn nguồn có chứng nhận 80 Plus Bronze trở lên và thương hiệu uy tín. Nguồn tốt giúp máy chạy mát hơn, ít tiếng ồn hơn và bảo vệ linh kiện khi điện chập chờn.',
    ],
  },
  {
    slug: 'khuyen-mai-cuoi-nam',
    title: 'Khuyến mãi cuối năm: giảm đến 15% cho đơn linh kiện PC',
    tag: 'Khuyến mãi',
    date: '2026-11-20',
    excerpt: 'Nhập mã giảm giá khi thanh toán để nhận ưu đãi cho CPU, RAM, SSD và nhiều nhóm hàng khác.',
    paragraphs: [
      'Từ nay đến hết tháng 12, NeonRig áp dụng chương trình giảm giá cho đơn hàng linh kiện PC.',
      'Bạn nhập mã giảm giá ở bước thanh toán, hệ thống sẽ tự tính số tiền được giảm và tổng tiền mới.',
      'Mỗi mã có điều kiện riêng về giá trị đơn tối thiểu và số lượt sử dụng. Mã có thể kết thúc sớm khi hết lượt.',
    ],
  },
  {
    slug: 'ddr4-hay-ddr5',
    title: 'Nên mua RAM DDR4 hay DDR5 vào lúc này?',
    tag: 'Công nghệ',
    date: '2026-11-15',
    excerpt: 'So sánh tốc độ, giá và khả năng tương thích để chọn đúng loại RAM cho mainboard.',
    paragraphs: [
      'DDR5 có băng thông cao hơn rõ rệt, phù hợp với các nền tảng CPU đời mới.',
      'DDR4 vẫn là lựa chọn tiết kiệm nếu bạn nâng cấp máy cũ, vì mainboard chỉ hỗ trợ một loại RAM.',
      'Trước khi mua, hãy kiểm tra mainboard hỗ trợ DDR4 hay DDR5 và dung lượng tối đa mỗi khe.',
    ],
  },
  {
    slug: 'lap-may-lan-dau',
    title: '7 bước lắp ráp PC cho người mới bắt đầu',
    tag: 'Hướng dẫn',
    date: '2026-11-08',
    excerpt: 'Từ gắn CPU, tản nhiệt, RAM đến đi dây nguồn và bật máy lần đầu.',
    paragraphs: [
      'Chuẩn bị tua vít, dây rút và một mặt bàn rộng, sạch, khô ráo.',
      'Thứ tự gợi ý: lắp CPU và RAM lên mainboard, gắn tản nhiệt, đưa mainboard vào case, lắp nguồn, ổ cứng, card đồ họa rồi đi dây.',
      'Bật máy lần đầu ngoài case (thử nhanh) giúp phát hiện lỗi sớm trước khi đi dây gọn gàng.',
    ],
  },
  {
    slug: 'ra-mat-neonrig',
    title: 'NeonRig chính thức ra mắt cửa hàng trực tuyến',
    tag: 'Cửa hàng',
    date: '2026-11-01',
    excerpt: 'Mua linh kiện PC trực tuyến, theo dõi đơn hàng và nhắn tin với shop ngay trên web.',
    paragraphs: [
      'NeonRig ra mắt cửa hàng trực tuyến với đầy đủ nhóm linh kiện PC.',
      'Bạn có thể tìm sản phẩm theo mã và thông số, đặt hàng, thanh toán khi nhận hàng, chuyển khoản hoặc VNPay.',
      'Mọi thắc mắc, bạn nhắn tin trực tiếp với shop trong mục Tin nhắn sau khi đăng nhập.',
    ],
  },
  {
    slug: 'ssd-nvme-gen4',
    title: 'SSD NVMe Gen4 có thực sự nhanh hơn khi chơi game?',
    tag: 'Công nghệ',
    date: '2026-10-28',
    excerpt: 'Thời gian tải game, khởi động máy và những trường hợp Gen4 tạo khác biệt rõ.',
    paragraphs: [
      'SSD NVMe Gen4 có tốc độ đọc ghi tuần tự gấp đôi Gen3 trên giấy tờ.',
      'Khi chơi game, khác biệt về thời gian tải thường chỉ vài giây, nhưng rõ hơn khi chép tệp lớn hoặc dựng video.',
      'Nếu mainboard hỗ trợ, Gen4 là lựa chọn đáng tiền vì giá đã gần với Gen3.',
    ],
  },
]

function compareNewestFirst(a: NewsArticle, b: NewsArticle): number {
  if (a.date > b.date) {
    return -1
  }
  if (a.date < b.date) {
    return 1
  }
  return 0
}

export function getLatestArticles(limit: number): NewsArticle[] {
  const copy = [...NEWS_ARTICLES]
  copy.sort(compareNewestFirst)
  return copy.slice(0, limit)
}

export function findArticle(slug: string): NewsArticle | null {
  for (const article of NEWS_ARTICLES) {
    if (article.slug === slug) {
      return article
    }
  }
  return null
}

export function formatNewsDate(text: string): string {
  const parts = text.split('-')
  if (parts.length !== 3) {
    return text
  }
  return parts[2] + '/' + parts[1] + '/' + parts[0]
}
