import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { fileURLToPath } from 'node:url';

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@sigap/shared': fileURLToPath(new URL('../shared/src/index.ts', import.meta.url)),
      '@sigap/fixtures': fileURLToPath(new URL('../fixtures/index.ts', import.meta.url)),
      '@sigap/server': fileURLToPath(new URL('../server/src/index.ts', import.meta.url)),
    },
  },
  server: { port: 5173, host: true },
});
