import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: { port: 3000, host: '0.0.0.0' },
  build: {
    sourcemap: false,
    rollupOptions: {
      output: {
        manualChunks(id) {
          if (!id.includes('node_modules')) return;
          if (/node_modules\/(react|react-dom|scheduler)\//.test(id)) return 'react-vendor';
          if (id.includes('node_modules/@tanstack/')) return 'query-vendor';
          if (id.includes('node_modules/pdfjs-dist/')) return 'pdf-vendor';
          if (id.includes('node_modules/smiles-drawer/')) return 'molecule-vendor';
          if (id.includes('node_modules/katex/')) return 'math-vendor';
        }
      }
    }
  }
});
