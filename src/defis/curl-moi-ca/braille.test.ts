import { expect, test } from 'vitest';
import { SOUVENIRS } from '../../core/index.ts';
import { traitEnTexte } from './braille.ts';

const souvenir = SOUVENIRS.find((s) => s.id === 'onde-gravitationnelle-2015');
if (!souvenir) throw new Error('Le souvenir onde-gravitationnelle-2015 est introuvable.');
const trait = souvenir.trait;
const VIDE = '⠀';

function nonVides(lignes: string[]): number {
  return lignes.join('').replaceAll(VIDE, '').length;
}

test('le trait entier tient en 12 lignes de 40 caractères', () => {
  const lignes = traitEnTexte(trait, 1);
  expect(lignes).toHaveLength(12);
  for (const ligne of lignes) expect([...ligne]).toHaveLength(40);
});

test('un trait dessiné à 0 ne contient que des caractères braille vides', () => {
  for (const ligne of traitEnTexte(trait, 0)) expect(ligne).toBe(VIDE.repeat(40));
});

test('le trait entier allume plus de caractères que sa moitié', () => {
  expect(nonVides(traitEnTexte(trait, 1))).toBeGreaterThan(nonVides(traitEnTexte(trait, 0.5)));
});

test('la largeur et la hauteur se choisissent', () => {
  const lignes = traitEnTexte(trait, 1, 20, 6);
  expect(lignes).toHaveLength(6);
  for (const ligne of lignes) expect([...ligne]).toHaveLength(20);
});

test('un trait sans points ne plante pas et reste vide', () => {
  const lignes = traitEnTexte([], 1);
  expect(lignes).toHaveLength(12);
  for (const ligne of lignes) expect(ligne).toBe(VIDE.repeat(40));
});
