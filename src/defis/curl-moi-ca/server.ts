import type { Context } from 'hono';
import type { DefiServeur } from '../types.ts';
import { estTerminal } from './client.ts';
import { accueil } from './ecrans.ts';

/** Répond en texte brut, jamais en HTML. */
export function texte(c: Context, corps: string, statut: 200 | 404 | 429 = 200): Response {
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
};

export default brancher;
