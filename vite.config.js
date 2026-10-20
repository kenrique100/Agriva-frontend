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
    // Force IPv4 for the dev server itself — avoids localhost/::1 ambiguity
    host: '127.0.0.1',
    port: 5173,
    proxy: {
      '/api': {
        target: 'http://127.0.0.1:8081',
        changeOrigin: true,
        secure: false,
        ws: false,
        // Disable keep-alive so a dropped connection can't poison the pool
        // and cascade into more socket hang ups.
        headers: { Connection: 'close' },
        // Bump timeouts — Spring Boot + Kafka can be slow on first request.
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
        advancedChunks: {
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