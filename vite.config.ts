import path from 'path'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, './src'),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      // Branded short links (Link Manager) - the public redirect
      // (`GET /l/:slug`) is mounted directly on the API server outside
      // `/api` (see server/src/app.ts), so it needs its own proxy entry.
      '/l': {
        target: 'http://localhost:4000',
        changeOrigin: true,
      },
      // Real-time Orders/KDS updates (server/src/realtime/socket.ts).
      '/socket.io': {
        target: 'http://localhost:4000',
        changeOrigin: true,
        ws: true,
      },
    },
  },
})
