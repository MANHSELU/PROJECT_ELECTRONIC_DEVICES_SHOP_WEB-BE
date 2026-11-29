export const SHOP_NAME = 'NeonRig'
export const SHOP_NAME_FIRST = 'Neon'
export const SHOP_NAME_SECOND = 'Rig'
export const SHOP_TAGLINE =
  'Linh kiện PC chính hãng cho game thủ và người làm sáng tạo: CPU, VGA, RAM, mainboard, SSD, nguồn, case và tản nhiệt.'
export const SHOP_ADDRESS = '123 Đường Demo, Phường Bến Nghé, Quận 1, TP. Hồ Chí Minh'
export const SHOP_HOTLINE = '0900 000 000'
export const SHOP_HOTLINE_LINK = 'tel:0900000000'
export const SHOP_EMAIL = 'hotro@neonrig.vn'
export const SHOP_HOURS = '8:00 - 21:00, Thứ 2 đến Chủ nhật'
export const SHOP_YEAR = 2026

export interface SocialLink {
  name: string
  file: string
  url: string
  darkColor: string
  lightColor: string
}

export const SOCIAL_LINKS: SocialLink[] = [
  { name: 'Facebook', file: 'facebook', url: 'https://www.facebook.com', darkColor: '#0866FF', lightColor: '#0866FF' },
  { name: 'YouTube', file: 'youtube', url: 'https://www.youtube.com', darkColor: '#FF0000', lightColor: '#FF0000' },
  { name: 'TikTok', file: 'tiktok', url: 'https://www.tiktok.com', darkColor: '#E6E9F5', lightColor: '#000000' },
  { name: 'Zalo', file: 'zalo', url: 'https://zalo.me', darkColor: '#0068FF', lightColor: '#0068FF' },
]
