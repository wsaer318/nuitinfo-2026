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
