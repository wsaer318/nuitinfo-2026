import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { resultat } from './resultat.ts';

const onde = 'onde-gravitationnelle-2015';
const lisa = 'premiere-vague-lisa-2037';

test('classe les souvenirs ravivés et joint les visites du premier', () => {
  const musee = creerMusee(
    journalEnMemoire([
      { genre: 'ouverture', quand: 0 },
      { genre: 'visite', id: 'v1', souvenir: onde, quand: 1000, provenance: 'pages' },
      { genre: 'visite', id: 'v2', souvenir: onde, quand: 2000, provenance: 'terminal' },
      { genre: 'visite', id: 'v3', souvenir: lisa, quand: 3000, provenance: 'pages' },
    ]),
    { horloge: () => 5000 },
  );

  const { classement, premier } = resultat(musee);
  expect(classement.map(({ souvenir, ravivages }) => ({ souvenir, ravivages }))).toEqual([
    { souvenir: onde, ravivages: 2 },
    { souvenir: lisa, ravivages: 1 },
  ]);
  expect(premier).toEqual({ ...classement[0], visites: musee.visites(onde) });
  expect(premier?.visites).toHaveLength(2);
  expect(resultat(musee, 1).classement).toEqual(classement.slice(0, 1));
});

test('départage les égalités par identifiant', () => {
  const musee = creerMusee(
    journalEnMemoire([
      { genre: 'ouverture', quand: 0 },
      { genre: 'visite', id: 'v1', souvenir: lisa, quand: 1000, provenance: 'pages' },
      { genre: 'visite', id: 'v2', souvenir: onde, quand: 2000, provenance: 'pages' },
    ]),
    { horloge: () => 5000 },
  );

  expect(resultat(musee).classement.map(({ souvenir }) => souvenir)).toEqual([onde, lisa]);
});

test('renvoie un classement vide avant le premier ravivage', () => {
  const musee = creerMusee(journalEnMemoire());
  expect(resultat(musee)).toMatchObject({ classement: [], premier: null });
});
