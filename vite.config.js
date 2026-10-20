import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import path from 'path'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "./src"),
    },
  },
  server: {
    // REMOVED: host: '127.0.0.1'  →  browser goes back to localhost:5173
    port: 5173,
    proxy: {
      '/api': {
        // Keep this on 127.0.0.1 — fixes the Windows socket hang-up
        target: 'http://127.0.0.1:8081',
        changeOrigin: true,
        secure: false,
        ws: false,
        headers: { Connection: 'close' },
        proxyTimeout: 30000,
        timeout: 30000,
        configure: (proxy) => {
          proxy.on('error', (err, req) => {
            console.error(`[vite proxy] ${req.method} ${req.url} → ${err.message}`);
          });
          proxy.on('proxyReq', (proxyReq, req) => {
            console.log(`[vite proxy] ${req.method} ${req.url} → 127.0.0.1:8081`);
          });
          proxy.on('proxyRes', (proxyRes, req) => {
            console.log(`[vite proxy] ${req.method} ${req.url} ← ${proxyRes.statusCode}`);
          });
        },
      },
    },
  },
  build: {
    chunkSizeWarningLimit: 600,
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/ },
            { name: 'router',       test: /[\\/]node_modules[\\/]react-router/ },
            { name: 'charts',       test: /[\\/]node_modules[\\/]recharts/ },
          ],
        },
      },
    },
  },
})