import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import process from 'node:process'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    watch: {
      usePolling: true,
    },
    proxy: {
      '/weather': process.env.VITE_DEV_API_TARGET || 'http://localhost:5000',
      '/places': process.env.VITE_DEV_API_TARGET || 'http://localhost:5000',
    },
  },
})
