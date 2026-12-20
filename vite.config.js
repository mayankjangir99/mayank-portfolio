import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Set base to '/<repo-name>/' when deploying to GitHub Pages project sites.
// Keep '/' for Vercel, Netlify, or custom domains.
export default defineConfig({
  base: '/',
  plugins: [react()],
  build: {
    target: 'es2020',
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (id.includes('node_modules/three/')) return 'three-core';
          if (id.includes('node_modules/@react-three/') || id.includes('node_modules/n8ao') || id.includes('node_modules/postprocessing')) {
            return 'r3f-stack';
          }
          if (id.includes('node_modules/gsap') || id.includes('node_modules/lenis')) {
            return 'motion';
          }
          return undefined;
        },
      },
    },
  },
});
