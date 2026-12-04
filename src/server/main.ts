import { existsSync } from 'node:fs';
import { readFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import { serve } from '@hono/node-server';
import { serveStatic } from '@hono/node-server/serve-static';
import { creerMusee } from '../core/index.ts';
import { creerApp } from './app.ts';
import { politiqueCache } from './cache.ts';
import { journalSurFichier } from './journal.ts';

// Le serveur travaille toujours depuis la racine du dépôt, d'où qu'il soit lancé.
process.chdir(fileURLToPath(new URL('../../', import.meta.url)));

// `npm run dev:api` passe --dev : l'interface est alors servie par Vite.
const apiSeule = process.argv.includes('--dev');
const port = Number(process.env.PORT ?? 3000);
const racineWeb = 'dist/web';

if (!apiSeule && !existsSync(`${racineWeb}/index.html`)) {
  console.error(`Interface absente : ${racineWeb}/index.html. Lance « npm run build ».`);
  process.exit(1);
}

const ouvertLe =
  process.env.OUVERT_LE === undefined ? undefined : Date.parse(process.env.OUVERT_LE);
if (ouvertLe !== undefined && !Number.isFinite(ouvertLe)) {
  throw new Error('OUVERT_LE doit contenir une date ISO valide.');
}
const musee = creerMusee(journalSurFichier(), { ouvertLe });
const app = await creerApp(undefined, musee);

if (!apiSeule) {
  const index = await readFile(`${racineWeb}/index.html`, 'utf8');
  // L'interface : la page toujours revalidée, les fichiers à empreinte gardés un an.
  app.use('*', async (c, next) => {
    await next();
    if (!c.res.headers.has('Cache-Control')) {
      c.header('Cache-Control', politiqueCache(c.req.path));
    }
  });
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', (c) => c.html(index));
}

serve({ fetch: app.fetch, port }, (info) => {
  console.log(`Serveur prêt : http://localhost:${info.port}${apiSeule ? ' (API seule)' : ''}`);
});
