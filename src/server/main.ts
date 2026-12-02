import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { creerApp } from './app.ts';

// Le serveur travaille toujours depuis la racine du dépôt, d'où qu'il soit lancé.
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));

// `npm run dev:api` passe --dev : l'interface est alors servie par Vite.
const apiSeule = process.argv.includes('--dev');
const port = Number(process.env.PORT ?? 3000);
const racineWeb = 'dist/web';

const app = await creerApp();

if (!apiSeule) {
  if (!existsSync(`${racineWeb}/index.html`)) {
    console.error(`Interface absente : ${racineWeb}/index.html. Lance « npm run build ».`);
    process.exit(1);
  }
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', async (c) => c.html(await readFile(`${racineWeb}/index.html`, 'utf8')));
}

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Serveur prêt : http://localhost:${info.port}${apiSeule ? ' (API seule)' : ''}`);
});
