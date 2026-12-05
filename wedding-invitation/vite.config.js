import { defineConfig } from 'vite';
import { resolve } from 'node:path';

export default defineConfig({
  build: {
    target: 'es2020',
    rollupOptions: {
      input: { main: resolve(__dirname, 'index.html'), admin: resolve(__dirname, 'admin.html'), studio: resolve(__dirname, 'studio.html') },
      output: { manualChunks: { gsap: ['gsap'], qr: ['qrcode'] } },
    },
  },
});
