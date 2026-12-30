import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { create_local_api_vite_plugin } from './vite_local_api_middleware.ts';

const frontend_dir = path.dirname(fileURLToPath(import.meta.url));

export default defineConfig({
  root: frontend_dir,
  plugins: [react(), tailwindcss(), create_local_api_vite_plugin()],
  build: {
    outDir: path.join(frontend_dir, 'dist'),
    emptyOutDir: true,
    rollupOptions: {
      output: {
        manualChunks: {
          'react-vendor': ['react', 'react-dom'],
          'leaflet-vendor': ['leaflet'],
        },
      },
    },
  },
  server: {
    port: 5173,
    strictPort: true,
  },
});
