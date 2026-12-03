import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import { REGLE } from './resultat.ts';
import brancher from './server.ts';

test('la route du défi expose la règle et le résultat', async () => {
  const musee = creerMusee(journalEnMemoire());
  const app = await creerApp([{ nom: 'data-detective', brancher }], musee);
  const reponse = await app.request('/api/defis/data-detective/resultat');

  expect(reponse.status).toBe(200);
  expect(await reponse.json()).toEqual({ regle: REGLE, classement: [], premier: null });
});

const cheminCas = '/api/defis/data-detective/cas';

test('rejoue puis relit un cas sans changer le journal ni les compteurs', async () => {
  const souvenir = 'onde-gravitationnelle-2015';
  const musee = creerMusee(
    journalEnMemoire([
      { genre: 'ouverture', quand: 0 },
      { genre: 'visite', id: 'v1', souvenir, quand: 1000, provenance: 'pages' },
    ]),
    { horloge: () => 5000 },
  );
  const app = await creerApp([{ nom: 'data-detective', brancher }], musee);
  const visitesAvant = musee.visites();
  const memoireAvant = musee.memoire();

  const creation = await app.request(cheminCas, { method: 'POST' });
  expect(creation.status).toBe(200);
  const cree: unknown = await creation.json();
  expect(cree).toMatchObject({
    id: 'cas-1',
    souvenir,
    exemple: false,
    controle: { total: 2, totalCorrige: 1 },
  });
  const lecture = await app.request(`${cheminCas}/cas-1`);
  expect(lecture.status).toBe(200);
  expect(await lecture.json()).toEqual(cree);

  const inconnu = await app.request(`${cheminCas}/inconnu`);
  expect(inconnu.status).toBe(404);
  expect(await inconnu.json()).toEqual({ erreur: 'cas inconnu' });
  expect(musee.visites()).toEqual(visitesAvant);
  expect(musee.memoire()).toEqual(memoireAvant);
});

test('garde les 50 derniers cas', async () => {
  const musee = creerMusee(journalEnMemoire());
  const app = await creerApp([{ nom: 'data-detective', brancher }], musee);
  for (let rang = 1; rang <= 51; rang += 1) {
    const reponse = await app.request(cheminCas, { method: 'POST' });
    expect(reponse.status).toBe(200);
    expect(await reponse.json()).toMatchObject({ id: `cas-${rang}`, exemple: true });
  }
  expect((await app.request(`${cheminCas}/cas-1`)).status).toBe(404);
  expect((await app.request(`${cheminCas}/cas-2`)).status).toBe(200);
  expect((await app.request(`${cheminCas}/cas-51`)).status).toBe(200);
});
