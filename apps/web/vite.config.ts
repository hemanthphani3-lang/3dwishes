import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '../../', '');
  const apiTarget = env.VITE_API_URL || env.API_BASE_URL || 'http://localhost:4000';

  return {
    envDir: '../..',
    plugins: [react()],
    resolve: {
      dedupe: ['three', 'react', 'react-dom'],
    },
    server: {
      port: 5173,
      host: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/room': {
          target: 'ws://localhost:2567',
          ws: true,
          changeOrigin: true,
        },
      },
    },
    preview: {
      port: 4173,
      host: true,
      proxy: {
        '/api': {
          target: apiTarget,
          changeOrigin: true,
        },
        '/room': {
          target: 'ws://localhost:2567',
          ws: true,
          changeOrigin: true,
        },
      },
    },
    build: {
      target: 'es2022',
    },
  };
});
