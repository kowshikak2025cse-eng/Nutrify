import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    // Proxy /api calls to the Express backend during local development.
    // This means you only need `VITE_API_URL` unset (or empty) even locally
    // if you prefer, but the .env fallback also works.
    proxy: {
      '/api': {
        target: 'http://localhost:3000',
        changeOrigin: true
      }
    }
  }
});
