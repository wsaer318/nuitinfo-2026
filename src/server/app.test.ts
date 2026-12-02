import { expect, test, vi } from 'vitest';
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
  const app = await creerApp([]);
  const reponse = await app.request('/api/nexiste-pas');
  expect(reponse.status).toBe(404);
});

test('un défi peut ajouter une route et intercepter les routes du sujet', async () => {
  const app = await creerApp([
    {
      nom: 'sain',
      brancher: (a, nom) => {
        a.use('*', async (c, next) => {
          c.header('x-defi', nom);
          await next();
        });
        a.get(`/api/defis/${nom}`, (c) => c.json({ ok: true }));
      },
    },
  ]);
  expect((await app.request('/api/defis/sain')).status).toBe(200);
  const etat = await app.request('/api/etat');
  expect(etat.headers.get('x-defi')).toBe('sain');
  expect(((await etat.json()) as { defis: string[] }).defis).toEqual(['sain']);
});

test('un défi qui échoue au branchement ne laisse ni route ni middleware', async () => {
  const journal = vi.spyOn(console, 'error').mockImplementation(() => {});
  const app = await creerApp([
    {
      nom: 'casse',
      brancher: (a, nom) => {
        a.use('*', async (c, next) => {
          c.header('x-defi', nom);
          await next();
        });
        a.get(`/api/defis/${nom}`, (c) => c.json({ ok: true }));
        throw new Error('panne');
      },
    },
  ]);
  expect((await app.request('/api/defis/casse')).status).toBe(404);
  const etat = await app.request('/api/etat');
  expect(etat.headers.get('x-defi')).toBeNull();
  expect(((await etat.json()) as { defis: string[] }).defis).toEqual([]);
  expect(journal).toHaveBeenCalled();
  journal.mockRestore();
});
