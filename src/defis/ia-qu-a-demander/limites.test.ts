import { expect, test } from 'vitest';
import { creerLimiteur, hotesDeConfiance, verifierProvenance } from './limites.ts';

const PERMIS = hotesDeConfiance('remanence.example, Autre.Example');

test('les hôtes de confiance : locaux sur tout port, plus ceux de la configuration', () => {
  expect([...hotesDeConfiance(undefined)]).toEqual(['localhost', '127.0.0.1', '[::1]']);
  expect(PERMIS.has('remanence.example')).toBe(true);
  expect(PERMIS.has('autre.example')).toBe(true);
  expect(hotesDeConfiance(' , ').size).toBe(3);
});

test("l'hôte doit être de confiance, quel que soit le port", () => {
  const v = (hote: string | undefined) => verifierProvenance({ hote, origine: undefined }, PERMIS);
  expect(v('localhost:3400')).toBe('ok');
  expect(v('127.0.0.1')).toBe('ok');
  expect(v('[::1]:3000')).toBe('ok');
  expect(v('remanence.example')).toBe('ok');
  expect(v('REMANENCE.example:443')).toBe('ok');
  expect(v('pirate.example')).toBe('hote');
  expect(v('remanence.example.pirate.example')).toBe('hote');
  expect(v(undefined)).toBe('hote');
  expect(v('')).toBe('hote');
});

test("l'origine, si elle est présente, doit être de confiance", () => {
  const v = (origine: string) => verifierProvenance({ hote: 'remanence.example', origine }, PERMIS);
  expect(v('https://remanence.example')).toBe('ok');
  expect(v('http://localhost:5173')).toBe('ok');
  expect(v('https://malveillant.example')).toBe('origine');
  expect(v('null')).toBe('origine');
  expect(v('file:///etc/passwd')).toBe('origine');
});

test('un hôte et une origine concordants mais non autorisés sont refusés', () => {
  expect(
    verifierProvenance({ hote: 'pirate.example', origine: 'https://pirate.example' }, PERMIS),
  ).toBe('hote');
});

test('le limiteur plafonne chaque clé sur sa fenêtre glissante', () => {
  let maintenant = 0;
  const limiteur = creerLimiteur({ max: 3, fenetreMs: 1000, horloge: () => maintenant });
  expect([1, 2, 3, 4].map(() => limiteur.accepter('a'))).toEqual([true, true, true, false]);
  // Une autre connexion garde son propre compte.
  expect(limiteur.accepter('b')).toBe(true);
  maintenant = 999;
  expect(limiteur.accepter('a')).toBe(false);
  maintenant = 1000;
  expect(limiteur.accepter('a')).toBe(true);
});
