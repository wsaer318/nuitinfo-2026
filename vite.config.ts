import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

// Deux sessions sur la même machine choisissent chacune leurs ports :
// PORT pour le serveur, PORT_WEB pour l'interface.
const portApi = Number(process.env.PORT ?? 3000);
const portWeb = Number(process.env.PORT_WEB ?? 5173);

// L'interface vit dans src/web. En développement, seuls les appels /api partent
// vers le serveur Node : tout le reste est servi par Vite.
export default defineConfig({
  root: 'src/web',
  publicDir: '../../public',
  plugins: [react()],
  build: { outDir: '../../dist/web', emptyOutDir: true },
  server: {
    port: portWeb,
    strictPort: true,
    proxy: { '/api': `http://localhost:${portApi}` },
  },
});
