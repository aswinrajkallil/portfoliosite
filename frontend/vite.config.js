import { CONTACT_EMAIL } from '../shared/portfolio.mjs'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  define: { 'import.meta.env.VITE_CONTACT_EMAIL': JSON.stringify(CONTACT_EMAIL) },
  plugins: [
    react(),
    {
      name: 'preview-admin-shell',
      configurePreviewServer(server) {
        server.middlewares.use((req, _res, next) => {
          if (/^\/admin\/aswin(?:[/?]|$)/.test(req.url)) req.url = '/admin-shell.html'
          next()
        })
      },
    },
  ],
})
