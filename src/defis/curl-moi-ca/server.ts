import type { Context } from 'hono';
import type { DefiServeur } from '../types.ts';
import { estTerminal } from './client.ts';

/** Répond en texte brut, jamais en HTML. */
export function texte(c: Context, corps: string, statut: 200 | 404 | 429 = 200): Response {
  c.header('Vary', 'User-Agent, Accept');
  return c.text(corps, statut, { 'Content-Type': 'text/plain; charset=utf-8' });
}

export function terminal(c: Context): boolean {
  return estTerminal(c.req.header('Accept'), c.req.header('User-Agent'));
}

const brancher: DefiServeur = (app, _nom, musee) => {
  app.get('/', async (c, next) => {
    // Un navigateur : on laisse passer, le site répond comme d'habitude.
    if (!terminal(c)) {
      await next();
      c.res.headers.append('Vary', 'User-Agent, Accept');
      return;
    }
    return texte(c, `Rémanence\n${musee.souvenirs.length} souvenirs\n`);
  });
};

export default brancher;
