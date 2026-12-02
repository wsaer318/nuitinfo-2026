import { Hono } from 'hono';
import { etat } from '../core/index.ts';
import { chargerDefisServeur } from './defis.ts';

/** Construit l'application HTTP : les défis d'abord, puis les routes du sujet. */
export async function creerApp(): Promise<Hono> {
  const app = new Hono();

  const defis = await chargerDefisServeur();
  for (const defi of defis) {
    try {
      defi.brancher(app, defi.nom);
    } catch (erreur) {
      console.error(`[défi ${defi.nom}] ignoré, branchement impossible :`, erreur);
    }
  }

  app.get('/api/etat', (c) => c.json({ ...etat(), defis: defis.map((d) => d.nom) }));

  app.all('/api/*', (c) => c.json({ erreur: 'Route inconnue' }, 404));

  return app;
}
