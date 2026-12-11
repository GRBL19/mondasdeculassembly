import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  optimizeDeps: {
    include: ['react-is']
  },
  server: {
    port: 3000,
    proxy: {
      '/api': {
        target: 'const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';
const response = await fetch(`${API_URL}/api/data`); ',
        changeOrigin: true
      }
    }
  }
});

