export type Theme = 'light' | 'dark'

const STORAGE_KEY = 'theme'

export function getCurrentTheme(): Theme {
  if (document.documentElement.classList.contains('light')) {
    return 'light'
  }
  if (document.documentElement.classList.contains('dark')) {
    return 'dark'
  }
  return 'dark'
}

export function setTheme(theme: Theme): void {
  if (theme === 'dark') {
    document.documentElement.classList.add('dark')
  } else {
    document.documentElement.classList.remove('dark')
  }
  try {
    localStorage.setItem(STORAGE_KEY, theme)
  } catch (error) {
    console.log('Không lưu được chế độ giao diện')
  }
}
