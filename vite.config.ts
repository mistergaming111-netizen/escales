import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  // Chemins relatifs : le site fonctionne aussi dans un sous-dossier (GitHub Pages).
  base: './',
  plugins: [react()],
  server: { port: 5183, strictPort: true },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/data/') && id.endsWith('.json') ? 'monde' : id.includes('node_modules') ? 'vendor' : undefined) } },
  },
});
