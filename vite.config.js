import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    // in dev, forward /api calls to the Express proxy
    proxy: { '/api': 'http://localhost:3001' },
  },
})
