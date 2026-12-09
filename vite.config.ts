import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import { devApiPlugin } from './server/viteDevApi';

export default defineConfig(({ mode }) => {
  // No dev, as funções de /api leem process.env (como na Vercel).
  // Carrega o .env inteiro, inclusive variáveis sem prefixo VITE_ (ex.: WAHA_*).
  Object.assign(process.env, loadEnv(mode, process.cwd(), ''));

  return {
    plugins: [react(), tailwindcss(), devApiPlugin()],
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      hmr: process.env.DISABLE_HMR !== 'true',
    },
  };
});
