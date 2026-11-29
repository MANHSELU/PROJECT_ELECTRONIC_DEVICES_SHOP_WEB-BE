export interface ShoppingNeed {
  title: string
  description: string
  keyword: string
  iconPath: string
}

export const SHOPPING_NEEDS: ShoppingNeed[] = [
  {
    title: 'Gaming',
    description: 'Card đồ họa mạnh, CPU xung cao và RAM tốc độ lớn cho FPS mượt.',
    keyword: 'gaming',
    iconPath: 'M6 9h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 14H9l-1.6 1.8A3 3 0 0 1 2 14v-1a4 4 0 0 1 4-4zM7 11v3M5.5 12.5h3M16 12h.01M18 13h.01',
  },
  {
    title: 'Đồ họa & dựng phim',
    description: 'CPU nhiều nhân, RAM dung lượng lớn và SSD nhanh cho render, dựng video.',
    keyword: 'rtx',
    iconPath: 'M4 5h16v11H4zM8 20h8M12 16v4M8 12l3-3 2 2 3-3',
  },
  {
    title: 'Văn phòng',
    description: 'Cấu hình gọn, tiết kiệm điện, chạy êm cho học tập và làm việc hằng ngày.',
    keyword: 'ssd',
    iconPath: 'M4 6h16v10H4zM2 19h20M9 9h6M9 12h4',
  },
  {
    title: 'Streaming',
    description: 'Đủ sức vừa chơi vừa phát trực tiếp, mã hóa video ổn định.',
    keyword: 'stream',
    iconPath: 'M12 13a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8.5 7.5a5 5 0 0 0 0 7M15.5 7.5a5 5 0 0 1 0 7M5.5 4.5a9 9 0 0 0 0 13M18.5 4.5a9 9 0 0 1 0 13',
  },
]
