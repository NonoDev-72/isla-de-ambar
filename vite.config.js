import { defineConfig } from 'vite';

export default defineConfig({
  root: 'client',
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { port: 5173, fs: { allow: ['..'] }, proxy: { '/ws': { target: 'ws://localhost:8787', ws: true } } },
});
