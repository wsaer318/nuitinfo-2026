import { expect, test } from 'vitest';
import { SOUVENIRS } from '../../core/index.ts';
import { INCOHERENCES, prochainIndice, progression, verifier } from './enquete.ts';

test('l’enquête contient cinq incohérences numérotées sur cinq souvenirs futurs différents', () => {
  expect(INCOHERENCES).toHaveLength(5);
  expect(INCOHERENCES.map((incoherence) => incoherence.numero)).toEqual([1, 2, 3, 4, 5]);
  expect(new Set(INCOHERENCES.map((incoherence) => incoherence.souvenir)).size).toBe(5);

  for (const incoherence of INCOHERENCES) {
    const souvenir = SOUVENIRS.find((element) => element.id === incoherence.souvenir);
    expect(souvenir && souvenir.annee >= 2027).toBe(true);
  }
});

test('verifier compare le souvenir et le champ', () => {
  expect(verifier('aires-protegees-kunming-montreal-2034', 'cartel')?.numero).toBe(1);
  expect(verifier('aires-protegees-kunming-montreal-2034', 'lieu')).toBeNull();
  expect(verifier('souvenir-inconnu', 'cartel')).toBeNull();
});

test('progression ignore les numéros inconnus et les répétitions', () => {
  expect(progression([1, 1, 9])).toEqual({
    trouvees: 1,
    total: 5,
    finie: false,
  });
  expect(progression([1, 2, 3, 4, 5]).finie).toBe(true);
});

test('prochainIndice retourne le premier indice manquant', () => {
  expect(prochainIndice([1])).toBe('Le même ciel, pas la même planète.');
  expect(prochainIndice([1, 2, 3, 4, 5])).toBeNull();
});
