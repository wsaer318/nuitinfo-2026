import { expect, test } from 'vitest';
import { creerApp } from './app.ts';

test("/api/etat renvoie l'état du projet et la liste des défis", async () => {
  const app = await creerApp();
  const reponse = await app.request('/api/etat');
  expect(reponse.status).toBe(200);
  const corps = (await reponse.json()) as { projet: string; defis: string[] };
  expect(corps.projet).not.toBe('');
  expect(Array.isArray(corps.defis)).toBe(true);
});

test('une route /api inconnue renvoie 404 en JSON', async () => {
  const app = await creerApp();
  const reponse = await app.request('/api/nexiste-pas');
  expect(reponse.status).toBe(404);
});
