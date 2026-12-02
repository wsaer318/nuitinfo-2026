import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { creerApp } from './app.ts';

// À lancer depuis la racine du dépôt : `npm run dev:api` ou `npm start`.
const port = Number(process.env.PORT ?? 3000);
const racineWeb = 'dist/web';

const app = await creerApp();

// Après `npm run build`, le même serveur sert aussi l'interface.
if (existsSync(`${racineWeb}/index.html`)) {
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', async (c) => c.html(await readFile(`${racineWeb}/index.html`, 'utf8')));
}

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Serveur prêt : http://localhost:${info.port}`);
});
