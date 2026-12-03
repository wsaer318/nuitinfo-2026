import { Hono } from 'hono';
import { creerMusee, etat, journalEnMemoire, type Musee } from '../core/index.ts';
import { brancherDefis, chargerDefisServeur, type DefiCharge } from './defis.ts';
import { brancherRoutesMusee } from './routes-musee.ts';

/**
 * Construit l'application HTTP : les défis d'abord, puis les routes du sujet.
 * `defis` ne sert qu'aux tests ; par défaut, ils sont lus dans `src/defis/`.
 */
export async function creerApp(
  defis?: DefiCharge[],
  musee: Musee = creerMusee(journalEnMemoire()),
): Promise<Hono> {
  const app = new Hono();

  const actifs = brancherDefis(app, defis ?? (await chargerDefisServeur()), musee);

  app.get('/api/etat', (c) => c.json({ ...etat(), defis: actifs }));
  brancherRoutesMusee(app, musee);

  app.all('/api/*', (c) => c.json({ erreur: 'Route inconnue' }, 404));

  return app;
}
