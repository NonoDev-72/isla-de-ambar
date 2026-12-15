import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  root: 'client',
  plugins: [react()],
  build: { outDir: '../dist', emptyOutDir: true, chunkSizeWarningLimit: 900 },
  server: { port: 5173, fs: { allow: ['..'] }, proxy: { '/ws': { target: 'ws://localhost:8787', ws: true }, '/aviso-legal': 'http://localhost:8787', '/privacidad': 'http://localhost:8787' } },
});
