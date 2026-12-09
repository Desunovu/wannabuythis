import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    host: '0.0.0.0', port: 3000, strictPort: true,
    proxy: { '/api': { target: process.env.VITE_API_PROXY_TARGET || 'http://backend:8000', changeOrigin: true, rewrite: (path) => path.replace(/^\/api/, '') } },
  },
  preview: { host: '0.0.0.0', port: 3000, strictPort: true },
});
