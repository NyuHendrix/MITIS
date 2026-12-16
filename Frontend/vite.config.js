import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import { createCspPlugin } from './build/csp.js';

export default defineConfig(({ mode }) => {
  // "." es la raiz del proyecto (Frontend), donde vive el archivo .env de Vite.
  const env = loadEnv(mode, '.', 'VITE_');

  return {
    plugins: [react(), createCspPlugin(env)],
    server: { port: 5173 },
    test: {
      environment: 'jsdom',
      setupFiles: 'src/tests/setup.js',
      globals: true
    }
  };
});