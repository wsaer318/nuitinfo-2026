import { expect, test } from 'vitest';
import { SOUVENIRS } from './catalogue/souvenirs.ts';
import { etatDe, natureDe, partDessinee, situationDe } from './nettete.ts';

const HEURE = 3_600_000;

test.each([
  [-1, 1, 1, 'net'],
  [0, 1, 1, 'net'],
  [6, 0.875, 0.875, 'net'],
  [12, 0.75, 0.75, 'voile'],
  [42, 0.55, 0.55, 'voile'],
  [72, 0.35, 0.35, 'presque-efface'],
  [96, 0.275, 0.215, 'presque-efface'],
  [120, 0.2, 0.08, 'presque-efface'],
  [240, 0.2, 0.08, 'presque-efface'],
])('après %s h, la netteté et l’état correspondent à la courbe', (h, archive, rapporte, etat) => {
  expect(partDessinee('archive', 0, h * HEURE)).toBeCloseTo(archive);
  expect(partDessinee('rapporte', 0, h * HEURE)).toBeCloseTo(rapporte);
  expect(etatDe(0, h * HEURE)).toBe(etat);
});

test("la situation part de l'ouverture ou du dernier ravivage, y compris à l'époque zéro", () => {
  const [souvenir] = SOUVENIRS;
  expect.assert(souvenir);
  const maintenant = 120 * HEURE;
  expect(natureDe({ ...souvenir, annee: 2026 })).toBe('archive');
  expect(natureDe({ ...souvenir, annee: 2027 })).toBe('rapporte');
  const sansVisite = { maintenant, ouvertLe: 0, souvenirs: {} };
  expect(situationDe(souvenir, sansVisite, maintenant)).toEqual({
    dernierRavivage: null,
    ravivages: 0,
    nettete: 0.2,
    etat: 'presque-efface',
  });
  const souvenirs = { [souvenir.id]: { dernierRavivage: 0, ravivages: 2 } };
  expect(
    situationDe(souvenir, { maintenant, ouvertLe: maintenant, souvenirs }, maintenant),
  ).toMatchObject({ dernierRavivage: 0, ravivages: 2, nettete: 0.2 });
  souvenirs[souvenir.id] = { dernierRavivage: maintenant, ravivages: 3 };
  expect(situationDe(souvenir, { ...sansVisite, souvenirs }, maintenant)).toEqual({
    dernierRavivage: maintenant,
    ravivages: 3,
    nettete: 1,
    etat: 'net',
  });
});
