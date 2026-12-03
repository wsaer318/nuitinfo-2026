import type { Hono } from 'hono';
import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire, SALLES, SOUVENIRS } from '../core/index.ts';
import { creerApp } from './app.ts';

const archive = 'onde-gravitationnelle-2015';
const rapporte = 'premiere-vague-lisa-2037';

function raviver(app: Hono, id: string, session: string, provenance?: string): Promise<Response> {
  return Promise.resolve(
    app.request(`/api/souvenirs/${id}/raviver`, {
      method: 'POST',
      headers: { 'X-Session': session, 'Content-Type': 'application/json' },
      body: provenance === undefined ? undefined : JSON.stringify({ provenance }),
    }),
  );
}

test('les lectures exposent le catalogue complet et la mémoire sans compter de visite', async () => {
  const app = await creerApp(
    [],
    creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 }),
  );
  const catalogue = await app.request('/api/catalogue');
  expect(catalogue.status).toBe(200);
  expect(await catalogue.json()).toEqual({ salles: SALLES, souvenirs: SOUVENIRS });
  const memoire = await app.request('/api/memoire');
  expect(memoire.status).toBe(200);
  expect(await memoire.json()).toEqual({
    ouvertLe: 0,
    maintenant: 10,
    souvenirs: Object.fromEntries(
      SOUVENIRS.map(({ id }) => [id, { dernierRavivage: null, ravivages: 0 }]),
    ),
  });
  expect(await (await app.request('/api/visites')).json()).toEqual({ visites: [] });
});

test('le registre filtré concorde avec le compteur après acceptation, répétition et 404', async () => {
  const app = await creerApp([], creerMusee(journalEnMemoire(), { horloge: () => 30 }));
  const accepte = await raviver(app, archive, 'a', 'visite3d');
  expect(accepte.status).toBe(200);
  expect(await accepte.json()).toEqual({
    resultat: 'accepte',
    visite: 'v1',
    etat: { dernierRavivage: 30, ravivages: 1, nettete: 1, etat: 'net' },
  });
  const repete = await raviver(app, archive, 'a');
  expect(repete.status).toBe(200);
  expect(await repete.json()).toEqual({
    resultat: 'repete',
    etat: { dernierRavivage: 30, ravivages: 1, nettete: 1, etat: 'net' },
  });
  const inconnu = await raviver(app, 'inconnu', 'a');
  expect(inconnu.status).toBe(404);
  expect(await inconnu.json()).toEqual({ erreur: 'souvenir inconnu' });
  expect((await raviver(app, rapporte, 'a')).status).toBe(200);
  const filtre = await app.request(`/api/visites?souvenir=${archive}`);
  expect(filtre.status).toBe(200);
  const { visites } = (await filtre.json()) as { visites: unknown[] };
  expect(visites).toEqual([{ id: 'v1', souvenir: archive, quand: 30, provenance: 'visite3d' }]);
  expect(await (await app.request('/api/memoire')).json()).toMatchObject({
    souvenirs: { [archive]: { ravivages: visites.length } },
  });
  expect(await (await app.request('/api/visites')).json()).toEqual({
    visites: [...visites, { id: 'v2', souvenir: rapporte, quand: 30, provenance: 'pages' }],
  });
});

test('le plafond de trente acceptations est commun aux souvenirs et glisse sur une minute', async () => {
  let maintenant = 0;
  const app = await creerApp([], creerMusee(journalEnMemoire(), { horloge: () => maintenant }));
  for (let i = 0; i < 30; i++) {
    expect((await raviver(app, i % 2 ? archive : rapporte, `session-${i}`)).status).toBe(200);
  }
  maintenant = 59_999;
  const sature = await raviver(app, archive, 'en-attente');
  expect(sature.status).toBe(429);
  expect(await sature.json()).toEqual({ resultat: 'sature' });
  expect(await (await app.request('/api/memoire')).json()).toMatchObject({
    souvenirs: { [archive]: { ravivages: 15 }, [rapporte]: { ravivages: 15 } },
  });
  maintenant = 60_000;
  expect(await (await raviver(app, archive, 'en-attente')).json()).toMatchObject({
    resultat: 'accepte',
    visite: 'v31',
  });
});

test('X-Session est borné et, sans cet en-tête, adresse et agent distinguent les clients', async () => {
  const journal = journalEnMemoire();
  const app = await creerApp([], creerMusee(journal));
  const prefixe = 'x'.repeat(64);
  expect(await (await raviver(app, archive, `${prefixe}a`)).json()).toMatchObject({
    resultat: 'accepte',
  });
  expect(await (await raviver(app, archive, `${prefixe}b`)).json()).toMatchObject({
    resultat: 'repete',
  });

  function anonyme(adresse: string, agent: string) {
    return app.request(
      `/api/souvenirs/${archive}/raviver`,
      {
        method: 'POST',
        headers: { 'User-Agent': agent },
      },
      { incoming: { socket: { remoteAddress: adresse } } },
    );
  }

  expect(await (await anonyme('192.0.2.1', 'agent-a')).json()).toMatchObject({
    resultat: 'accepte',
  });
  expect(await (await anonyme('192.0.2.1', 'agent-a')).json()).toMatchObject({
    resultat: 'repete',
  });
  expect(await (await anonyme('192.0.2.2', 'agent-a')).json()).toMatchObject({
    resultat: 'accepte',
  });
  expect(await (await anonyme('192.0.2.1', 'agent-b')).json()).toMatchObject({
    resultat: 'accepte',
  });
  expect(JSON.stringify(journal.lire())).not.toMatch(/192\.0\.2\.|agent-|session|empreinte/);
});

test('un corps invalide ne compte pas de visite', async () => {
  const app = await creerApp([]);
  expect((await raviver(app, archive, 'a', 'invalide')).status).toBe(400);
  expect(
    (await app.request(`/api/souvenirs/${archive}/raviver`, { method: 'POST', body: '{' })).status,
  ).toBe(400);
  expect(await (await app.request('/api/visites')).json()).toEqual({ visites: [] });
});

function promettre(app: Hono, corps: string): Promise<Response> {
  return Promise.resolve(
    app.request('/api/promesses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: corps,
    }),
  );
}

test('le livre d’or compte les promesses par souvenir', async () => {
  const app = await creerApp([], creerMusee(journalEnMemoire(), { horloge: () => 10 }));
  const vide = await app.request('/api/promesses');
  expect(vide.status).toBe(200);
  expect(await vide.json()).toEqual({ promesses: {} });

  const corps = JSON.stringify({ souvenir: archive });
  const premiere = await promettre(app, corps);
  expect(premiere.status).toBe(200);
  expect(await premiere.json()).toEqual({ souvenir: archive, promesses: 1 });
  expect(await (await promettre(app, corps)).json()).toEqual({ souvenir: archive, promesses: 2 });

  expect(await (await app.request('/api/promesses')).json()).toEqual({
    promesses: { [archive]: 2 },
  });
});

test('une promesse invalide est refusée', async () => {
  const app = await creerApp([], creerMusee(journalEnMemoire(), { horloge: () => 10 }));
  const inconnu = await promettre(app, JSON.stringify({ souvenir: 'inconnu' }));
  expect(inconnu.status).toBe(404);
  expect(await inconnu.json()).toEqual({ erreur: 'souvenir inconnu' });
  expect((await promettre(app, '{')).status).toBe(400);
  expect((await promettre(app, '{}')).status).toBe(400);
  expect((await promettre(app, JSON.stringify({ souvenir: 12 }))).status).toBe(400);
  expect(await (await app.request('/api/promesses')).json()).toEqual({ promesses: {} });
});

test('une promesse ne compte aucune visite', async () => {
  const app = await creerApp([], creerMusee(journalEnMemoire(), { horloge: () => 10 }));
  expect((await promettre(app, JSON.stringify({ souvenir: archive }))).status).toBe(200);
  expect(await (await app.request('/api/visites')).json()).toEqual({ visites: [] });
});
