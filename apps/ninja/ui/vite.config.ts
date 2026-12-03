import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

/** Builds to ui/dist with the assets under /assets/; in dev, /api goes to the server on 8081. */
export default defineConfig({
  plugins: [react()],
  build: { outDir: 'dist', emptyOutDir: true, assetsDir: 'assets' },
  server: { proxy: { '/api': 'http://127.0.0.1:8081' } },
});
