import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// Dev server proxies /api calls to the Express backend on :3001, so the
// React app can just call fetch('/api/audit') without worrying about
// ports or CORS in either dev or production.
export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/api': 'http://localhost:3001',
    },
  },
  build: {
    outDir: 'dist',
  },
})
