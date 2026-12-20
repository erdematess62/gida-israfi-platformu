import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Cloudflare Tunnel gibi dış adreslerden erişim için (Vite varsayılan olarak yabancı Host başlığını reddeder)
    allowedHosts: ['.trycloudflare.com', 'localhost', '127.0.0.1'],
    proxy: { '/api': 'http://127.0.0.1:8000', '/uploads': 'http://127.0.0.1:8000' },
  },
})
