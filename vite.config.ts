import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// L'interface vit dans src/web. En développement, les appels /api partent vers le serveur Node.
export default defineConfig({
  root: 'src/web',
  publicDir: '../../public',
  plugins: [react()],
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: { port: 5173, proxy: { '/api': 'http://localhost:3000' } },
});
