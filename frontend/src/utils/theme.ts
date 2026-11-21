// Chế độ giao diện: 'light' hoặc 'dark', lưu trong localStorage
export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

// Đọc chế độ hiện tại từ class trên thẻ <html> (script trong index.html đã đặt sẵn)
export function getCurrentTheme(): Theme {
  if (document.documentElement.classList.contains('dark')) {
    return 'dark'
  }
  return 'light'
}

// Đổi class trên <html> và nhớ lựa chọn
export function setTheme(theme: Theme): void {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch (error) {
    // Trình duyệt chặn localStorage thì bỏ qua, vẫn đổi được trong phiên này
  }
}
