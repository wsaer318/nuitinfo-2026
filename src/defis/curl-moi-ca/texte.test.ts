import { expect, test } from 'vitest';
import {
  centrer,
  couper,
  cyan,
  gras,
  largeur,
  or,
  page,
  pale,
  regle,
  sansCouleur,
} from './texte.ts';

test('la largeur ne compte pas les codes de couleur', () => {
  expect(largeur(or('abc'))).toBe(3);
  expect(largeur(gras(cyan('é·…')))).toBe(3);
  expect(sansCouleur(pale('abc'))).toBe('abc');
});

test('couper garde chaque ligne sous 78 caractères sans rien perdre', () => {
  const mots = 'le souvenir pâlit si personne ne le ravive'.split(' ');
  const phrase = Array.from({ length: 60 }, (_, i) => mots[i % mots.length])
    .join(' ')
    .slice(0, 200)
    .trim();
  expect(phrase.length).toBeGreaterThanOrEqual(199);
  const lignes = couper(phrase);
  expect(lignes.length).toBeGreaterThan(1);
  for (const ligne of lignes) expect(largeur(ligne)).toBeLessThanOrEqual(78);
  expect(lignes.join(' ')).toBe(phrase);
});

test('couper un texte vide ne donne aucune ligne', () => {
  expect(couper('')).toEqual([]);
});

test('un mot plus long que la limite reste entier sur sa ligne', () => {
  const long = 'x'.repeat(20);
  expect(couper(`avant ${long} après`, 10)).toEqual(['avant', long, 'après']);
});

test('la règle fait 80 colonnes', () => {
  expect(largeur(regle())).toBe(80);
});

test('centrer ajoute les espaces à gauche', () => {
  expect(centrer('abc', 9)).toBe('   abc');
});

test('page joint les lignes et finit par un saut de ligne', () => {
  expect(page(['a', 'b'])).toBe('a\nb\n');
});
