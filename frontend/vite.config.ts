import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    port: 5173,
    strictPort: true,
    fallback: 'index.html',
  },
  test: {
    environment: 'jsdom',
    setupFiles: ['./tests/setup.ts'],
    coverage: {
      enabled: true,
      reporter: ['text'],
      include: ['src/**'],
      threshold: {
        statements: 45,
        branches: 45,
        functions: 45,
        lines: 45,
      },
    },
  },
});
