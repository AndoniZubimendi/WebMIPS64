import { fileURLToPath } from 'node:url';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

const workspaceRoot = fileURLToPath(new URL('../..', import.meta.url));
// GitHub Pages sirve el proyecto en /WebMIPS64/. En desarrollo usamos /.
const base = process.env.VITE_BASE ?? '/';

export default defineConfig({
  base,
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 5173,
    strictPort: true,
    fs: {
      allow: [workspaceRoot],
    },
  },
  preview: {
    host: '0.0.0.0',
    port: 4173,
    strictPort: true,
  },
  optimizeDeps: {
    exclude: ['@webmips64/core'],
  },
  build: {
    target: ['es2020', 'chrome90', 'safari14'],
    sourcemap: false,
  },
});
