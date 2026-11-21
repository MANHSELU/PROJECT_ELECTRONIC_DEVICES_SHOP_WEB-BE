import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Cấu hình Vite: cổng 5173 và proxy /api sang backend 8080
export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
