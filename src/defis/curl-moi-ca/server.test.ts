import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import brancher from './server.ts';

function app() {
  const musee = creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
  return creerApp([{ nom: 'curl-moi-ca', brancher }], musee);
}
const CURL = { 'User-Agent': 'curl/8.4.0', Accept: '*/*' };
const NAVIGATEUR = { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml' };

test('curl reçoit du texte sur la racine', async () => {
  const reponse = await (await app()).request('/', { headers: CURL });
  expect(reponse.status).toBe(200);
  expect(reponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(await reponse.text()).toContain('Rémanence');
});

test('un navigateur ne reçoit pas la version terminal', async () => {
  const reponse = await (await app()).request('/', { headers: NAVIGATEUR });
  // Dans ce test, rien d'autre ne sert `/` : 404 prouve que le défi a laissé passer.
  expect(reponse.status).toBe(404);
  expect(reponse.headers.get('vary')).toContain('User-Agent');
});
