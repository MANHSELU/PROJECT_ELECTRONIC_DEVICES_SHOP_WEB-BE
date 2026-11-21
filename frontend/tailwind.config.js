// Bảng màu và font theo docs/REQUIREMENTS.md mục 9
/** @type {import('tailwindcss').Config} */
export default {
  content: ['./index.html', './src/**/*.{ts,tsx}'],
  theme: {
    extend: {
      colors: {
        page: '#F8FAFC',
        navy: '#0F2A43',
        accent: '#C2410C',
        'accent-hover': '#9A3412',
        success: '#047857',
        warning: '#B45309',
        danger: '#B91C1C',
        info: '#1D4ED8',
        ink: '#0F172A',
        muted: '#475569',
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'monospace'],
      },
    },
  },
  plugins: [],
}
