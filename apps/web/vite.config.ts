import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  envDir: '../..',
  plugins: [react()],
  resolve: {
    dedupe: ['three', 'react', 'react-dom'],
  },
  server: {
    port: 5173,
    host: true,
  },
  build: {
    target: 'es2022',
  },
});
