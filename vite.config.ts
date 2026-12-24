import react from '@vitejs/plugin-react';
import { defineConfig, loadEnv } from 'vite';

export default defineConfig({
  // Chemins relatifs : le site fonctionne aussi dans un sous-dossier (GitHub Pages).
  base: './',
  // L'adresse publique vient du déploiement ; en local, un chemin relatif suffit.
  plugins: [react(), { name: 'adresse', transformIndexHtml: { order: 'pre', handler: (h) => h.split('%VITE_SITE%').join(loadEnv('', '.', 'VITE_').VITE_SITE ?? './') } }],
  server: { port: 5183, strictPort: true },
  build: {
    chunkSizeWarningLimit: 700,
    rollupOptions: { output: { manualChunks: (id) => (id.includes('/src/data/') && id.endsWith('.json') ? 'monde' : id.includes('node_modules') ? 'vendor' : undefined) } },
  },
});
