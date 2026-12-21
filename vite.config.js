import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig(({ mode }) => {
  const backend = loadEnv(mode, fileURLToPath(new URL('./backend', import.meta.url)), '');
  const target = `http://127.0.0.1:${process.env.PORT || backend.PORT || 5000}`;
  return {
    plugins: [react()],
    base: './',
    server: { proxy: { '/api': { target, changeOrigin: true } } }
  };
});
