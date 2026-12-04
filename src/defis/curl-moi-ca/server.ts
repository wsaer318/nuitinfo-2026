import { getConnInfo } from '@hono/node-server/conninfo';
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

/** Ramène une adresse IPv4 vue en IPv6 (`::ffff:192.0.2.1`) à sa forme courte. */
function adresseCourte(ip: string): string {
  return ip.startsWith('::ffff:') ? ip.slice(7) : ip;
}

/** Une adresse locale ou privée : celle de nginx ou de la passerelle Docker, jamais un client d'Internet. */
function estMandataire(ip: string): boolean {
  const v4 = /^(\d{1,3})\.(\d{1,3})\.\d{1,3}\.\d{1,3}$/.exec(ip);
  if (v4) {
    const a = Number(v4[1]);
    const b = Number(v4[2]);
    return a === 127 || a === 10 || (a === 172 && b >= 16 && b <= 31) || (a === 192 && b === 168);
  }
  return ip === '::1' || /^f[cd][0-9a-f]{2}:/i.test(ip);
}

/**
 * La session d'un terminal : l'adresse de sa connexion. Derrière nginx, celle que nginx
 * transmet dans `X-Real-IP`. Aucun en-tête envoyé par le client lui-même n'est cru.
 */
export function sessionTerminal(c: Context): string {
  const brute = c.env?.incoming ? getConnInfo(c).remote.address : undefined;
  const connexion = brute === undefined ? undefined : adresseCourte(brute);
  const relayee =
    connexion !== undefined && estMandataire(connexion)
      ? c.req.header('X-Real-IP')?.trim()
      : undefined;
  return `terminal:${relayee || connexion || 'adresse inconnue'}`;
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
    const session = sessionTerminal(c);
    const reponse = musee.raviver(id, { session, provenance: 'terminal' });
    const statut = reponse.resultat === 'inconnu' ? 404 : reponse.resultat === 'sature' ? 429 : 200;
    return texte(c, ravivage(musee, id, reponse.resultat, adresse(c)), statut);
  });
};

export default brancher;
