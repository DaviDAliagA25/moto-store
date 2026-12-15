import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    host: true, // permite abrir el sitio desde el celular en la misma red (http://IP-DE-TU-PC:5173)
    proxy: {
      // En desarrollo, /api se redirige al backend NestJS
      '/api': 'http://localhost:3000',
    },
  },
})
