import { expect, test } from 'vitest';
import { creerLimiteur, originePermise } from './limites.ts';

test("l'origine est permise si elle est absente, locale ou celle du site", () => {
  expect(originePermise(undefined, 'musee.example')).toBe(true);
  expect(originePermise('http://localhost:5173', 'musee.example')).toBe(true);
  expect(originePermise('http://127.0.0.1:3000', undefined)).toBe(true);
  expect(originePermise('http://[::1]:3000', undefined)).toBe(true);
  expect(originePermise('https://musee.example', 'musee.example')).toBe(true);
  expect(originePermise('https://MUSEE.example', 'Musee.Example')).toBe(true);
});

test('toute autre origine est refusée, même une qui ressemble au site', () => {
  expect(originePermise('https://malveillant.example', 'musee.example')).toBe(false);
  expect(originePermise('https://musee.example.malveillant.example', 'musee.example')).toBe(false);
  expect(originePermise('https://musee.example:8443', 'musee.example')).toBe(false);
  expect(originePermise('null', 'musee.example')).toBe(false);
  expect(originePermise('file:///etc/passwd', 'musee.example')).toBe(false);
  expect(originePermise('https://musee.example', undefined)).toBe(false);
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
