import { expect, test } from 'vitest';
import { SOUVENIRS } from './catalogue/souvenirs.ts';
import { plusMenaces } from './classement.ts';

test('le classement départage par netteté, nature, distance à 2026, puis identifiant', () => {
  const [base] = SOUVENIRS;
  expect.assert(base);
  const souvenirs = [
    { ...base, id: 'b-2046', annee: 2046 },
    { ...base, id: 'archive-proche', annee: 2020 },
    { ...base, id: 'archive-lointaine', annee: 2006 },
    { ...base, id: 'demain', annee: 2027 },
    { ...base, id: 'a-2046', annee: 2046 },
  ];
  const maintenant = 12 * 3_600_000;
  const memoire = { maintenant, ouvertLe: 0, souvenirs: {} };
  expect(plusMenaces(souvenirs, memoire, maintenant, 5).map(({ id }) => id)).toEqual([
    'a-2046',
    'b-2046',
    'demain',
    'archive-lointaine',
    'archive-proche',
  ]);
  const ravives = {
    ...memoire,
    souvenirs: { 'a-2046': { dernierRavivage: maintenant, ravivages: 1 } },
  };
  expect(plusMenaces(souvenirs, ravives, maintenant, 2).map(({ id }) => id)).toEqual([
    'b-2046',
    'demain',
  ]);
  expect(plusMenaces(souvenirs, memoire, maintenant, 0)).toEqual([]);
  expect(souvenirs[0]?.id).toBe('b-2046');
});
