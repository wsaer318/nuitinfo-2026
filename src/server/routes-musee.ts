import { createHash } from 'node:crypto';
import { getConnInfo } from '@hono/node-server/conninfo';
import type { Context, Hono } from 'hono';
import { estProvenance } from '../core/ravivage.ts';
import type { Musee, Provenance } from '../core/types.ts';

function sessionDe(c: Context): string {
  const session = c.req.header('X-Session')?.slice(0, 64);
  if (session) return `session:${session}`;

  const adresse = c.env?.incoming ? getConnInfo(c).remote.address : undefined;
  const agent = c.req.header('User-Agent');
  const empreinte = createHash('sha256')
    .update(JSON.stringify([adresse, agent]))
    .digest('hex')
    .slice(0, 32);
  return `empreinte:${empreinte}`;
}

function provenanceDe(texte: string): Provenance | undefined {
  if (!texte.trim()) return 'pages';
  const corps: unknown = JSON.parse(texte);
  if (!corps || typeof corps !== 'object' || Array.isArray(corps)) return undefined;
  if (!('provenance' in corps)) return 'pages';
  return estProvenance(corps.provenance) ? corps.provenance : undefined;
}

export function brancherRoutesMusee(app: Hono, musee: Musee): void {
  app.get('/api/memoire', (c) => c.json(musee.memoire()));
  app.get('/api/catalogue', (c) => c.json({ salles: musee.salles, souvenirs: musee.souvenirs }));
  app.get('/api/visites', (c) => c.json({ visites: musee.visites(c.req.query('souvenir')) }));

  app.post('/api/souvenirs/:id/raviver', async (c) => {
    const id = c.req.param('id');
    let provenance: Provenance | undefined;
    try {
      provenance = provenanceDe(await c.req.text());
    } catch (erreur) {
      if (!(erreur instanceof SyntaxError)) throw erreur;
    }
    if (!provenance) return c.json({ erreur: 'Provenance ou corps JSON invalide' }, 400);

    const reponse = musee.raviver(id, { session: sessionDe(c), provenance });
    if (reponse.resultat === 'inconnu') return c.json({ erreur: 'souvenir inconnu' }, 404);
    if (reponse.resultat === 'sature') return c.json({ resultat: 'sature' }, 429);
    return c.json(reponse);
  });

  app.get('/api/promesses', (c) => c.json({ promesses: musee.promesses() }));

  app.post('/api/promesses', async (c) => {
    let corps: unknown;
    try {
      corps = await c.req.json();
    } catch {
      return c.json({ erreur: 'Corps JSON invalide' }, 400);
    }
    const souvenir =
      corps && typeof corps === 'object' && 'souvenir' in corps ? corps.souvenir : undefined;
    if (typeof souvenir !== 'string') return c.json({ erreur: 'Souvenir manquant' }, 400);
    if (!musee.promettre(souvenir)) return c.json({ erreur: 'souvenir inconnu' }, 404);
    return c.json({ souvenir, promesses: musee.promesses()[souvenir] ?? 0 });
  });
}
