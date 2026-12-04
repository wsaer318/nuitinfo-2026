import type { Context } from 'hono';
import type { DefiServeur } from '../types.ts';
import { estTerminal } from './client.ts';
import { accueil, ephemere, ravivage, salle, salles, souvenir } from './ecrans.ts';

/** Répond en texte brut, jamais en HTML. */
export function texte(c: Context, corps: string, statut: 200 | 404 | 405 | 429 = 200): Response {
  c.header('Vary', 'User-Agent, Accept');
  return c.text(corps, statut, { 'Content-Type': 'text/plain; charset=utf-8' });
}

export function terminal(c: Context): boolean {
  return estTerminal(c.req.header('Accept'), c.req.header('User-Agent'));
}

export function adresse(c: Context): string {
  const url = new URL(c.req.url);
  const protocole = c.req.header('X-Forwarded-Proto') ?? url.protocol.replace(':', '');
  const hote = c.req.header('X-Forwarded-Host') ?? c.req.header('Host') ?? url.host;
  return `${protocole}://${hote}`;
}

const brancher: DefiServeur = (app, _nom, musee) => {
  app.get('/', async (c, next) => {
    // Un navigateur : on laisse passer, le site répond comme d'habitude.
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    return texte(c, accueil(musee, adresse(c)));
  });

  app.get('/salles', async (c, next) => {
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    return texte(c, salles(musee, adresse(c)));
  });

  app.get('/salles/:id', async (c, next) => {
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    const base = adresse(c);
    const ecran = salle(musee, c.req.param('id'), base);
    if (ecran === null) {
      return texte(c, `Salle inconnue.\nLes salles : curl -sL ${base}/salles\n`, 404);
    }
    return texte(c, ecran);
  });

  app.get('/souvenirs/:id', async (c, next) => {
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    const base = adresse(c);
    const ecran = souvenir(musee, c.req.param('id'), base);
    if (ecran === null) {
      return texte(c, `Souvenir inconnu.\nLes salles : curl -sL ${base}/salles\n`, 404);
    }
    return texte(c, ecran);
  });

  app.get('/ephemere', async (c, next) => {
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    return texte(c, ephemere(musee, adresse(c)));
  });

  // Un `GET` sur l'adresse de ravivage : le visiteur a oublié `-X POST`. On le lui dit en texte.
  app.get('/souvenirs/:id/raviver', async (c, next) => {
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    const base = adresse(c);
    const id = c.req.param('id');
    // On ne recopie jamais un identifiant inconnu dans une commande.
    if (!musee.souvenirs.some((s) => s.id === id)) {
      return texte(
        c,
        `Souvenir inconnu.
Les salles : curl -sL ${base}/salles
`,
        404,
      );
    }
    c.header('Allow', 'POST');
    return texte(
      c,
      `Pour raviver ce souvenir, envoyez une requête POST :
  curl -sL -X POST ${base}/souvenirs/${id}/raviver
`,
      405,
    );
  });

  app.post('/souvenirs/:id/raviver', async (c, next) => {
    if (!terminal(c)) {
      await next();
      return;
    }
    const id = c.req.param('id');
    const session = `terminal:${c.req.header('X-Forwarded-For') ?? c.req.header('User-Agent') ?? 'inconnu'}`;
    const reponse = musee.raviver(id, { session, provenance: 'terminal' });
    const statut = reponse.resultat === 'inconnu' ? 404 : reponse.resultat === 'sature' ? 429 : 200;
    return texte(c, ravivage(musee, id, reponse.resultat, adresse(c)), statut);
  });
};

export default brancher;
