import { expect, test } from 'vitest';
import type { Visite } from '../../core/index.ts';
import { fabriquerCas } from './cas.ts';

const souvenir = { id: 'a', titre: 'Souvenir A' };
const connus = new Set([souvenir.id]);

test('rejoue la dernière visite sans modifier les visites réelles', () => {
  const premieres: readonly Visite[] = Object.freeze([
    Object.freeze({ id: 'v1', souvenir: 'a', quand: 1000, provenance: 'pages' }),
    Object.freeze({ id: 'v2', souvenir: 'a', quand: 2000, provenance: 'terminal' }),
  ]);

  const cas = fabriquerCas('cas-1', souvenir, premieres, connus);
  expect(cas.exemple).toBe(false);
  expect(cas.visites).toEqual([...premieres, premieres[1]]);
  expect(cas.visites[0]).not.toBe(premieres[0]);
  expect(cas.visites[1]).not.toBe(cas.visites[2]);
  expect(cas.controle).toMatchObject({
    total: 3,
    totalCorrige: 2,
    anomalies: [{ genre: 'doublon', visite: premieres[1] }],
  });
});

test('utilise trois visites d’exemple quand le journal est vide', () => {
  const cas = fabriquerCas('cas-2', souvenir, [], connus);
  expect(cas.exemple).toBe(true);
  expect(cas.visites.map(({ id, quand }) => [id, quand])).toEqual([
    ['exemple-1', 1000],
    ['exemple-2', 2000],
    ['exemple-3', 3000],
    ['exemple-3', 3000],
  ]);
  expect(cas.controle).toMatchObject({
    total: 4,
    totalCorrige: 3,
    anomalies: [{ genre: 'doublon' }],
  });
});
