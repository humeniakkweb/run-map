import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// base: './' — збірка працює і з кореня домену, і з підпапки (GitHub Pages: /run-map/)
export default defineConfig({
  base: './',
  plugins: [react()],
  build: {
    target: 'es2022',
    chunkSizeWarningLimit: 1500,
  },
});
