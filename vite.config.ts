import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import { viteStaticCopy } from 'vite-plugin-static-copy';

export default defineConfig({
  plugins: [react(), viteStaticCopy({
    targets: [{
      src: 'node_modules/pdfjs-dist/{cmaps,standard_fonts,iccs,wasm}/*',
      dest: 'pdf-resources',
      rename: { stripBase: 2 },
    }],
  })],
  server: { host: '127.0.0.1' },
  build: { target: 'es2022' },
});
