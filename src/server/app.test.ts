import { expect, test, vi } from 'vitest';
import { creerMusee, journalEnMemoire } from '../core/index.ts';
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
  const musee = creerMusee(journalEnMemoire());
  const souvenir = 'onde-gravitationnelle-2015';
  const app = await creerApp(
    [
      {
        nom: 'sain',
        brancher: (a, nom, museeDuDefi) => {
          a.use('*', async (c, next) => {
            c.header('x-defi', nom);
            await next();
          });
          a.post(`/api/defis/${nom}`, (c) => {
            expect(museeDuDefi).toBe(musee);
            return c.json(
              museeDuDefi.raviver(souvenir, { session: 'test-defi', provenance: 'terminal' }),
            );
          });
        },
      },
    ],
    musee,
  );
  expect((await app.request('/api/defis/sain', { method: 'POST' })).status).toBe(200);
  const memoire = await app.request('/api/memoire');
  expect(await memoire.json()).toMatchObject({ souvenirs: { [souvenir]: { ravivages: 1 } } });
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
