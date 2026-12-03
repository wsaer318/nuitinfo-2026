import { expect, test } from 'vitest';
import type { Visite } from '../../core/index.ts';
import { controler } from './controle.ts';

const connus = new Set(['a', 'b']);
const v1: Visite = { id: 'v1', souvenir: 'a', quand: 1, provenance: 'pages' };
const v2: Visite = { id: 'v2', souvenir: 'a', quand: 2, provenance: 'pages' };
const v3: Visite = { id: 'v3', souvenir: 'b', quand: 1, provenance: 'pages' };
const v7: Visite = { id: 'v7', souvenir: 'zzz', quand: 1, provenance: 'pages' };

test('renvoie des totaux à zéro pour une liste vide', () => {
  expect(controler([], connus)).toEqual({ total: 0, anomalies: [], totalCorrige: 0 });
});

test('conserve trois visites sans anomalie', () => {
  expect(controler([v1, v2, v3], connus)).toEqual({ total: 3, anomalies: [], totalCorrige: 3 });
});

test('repère un identifiant répété même si les autres champs changent', () => {
  const doublon = { ...v2, quand: 4 };
  expect(controler([v1, v2, v3, doublon], connus)).toEqual({
    total: 4,
    anomalies: [
      {
        genre: 'doublon',
        visite: doublon,
        explication: "La visite v2 est enregistrée deux fois : elle ne doit compter qu'une fois.",
      },
    ],
    totalCorrige: 3,
  });
});

test('repère les visites identiques malgré deux identifiants distincts', () => {
  const doublon = { ...v1, id: 'v4' };
  const controle = controler([v1, doublon], connus);
  expect(controle.anomalies).toMatchObject([{ genre: 'doublon', visite: doublon }]);
  expect(controle.totalCorrige).toBe(1);
});

test('signale un souvenir inconnu puis donne la priorité au doublon', () => {
  const controle = controler([v1, v7, v7], connus);
  expect(controle.anomalies).toMatchObject([
    {
      genre: 'souvenir-inconnu',
      visite: v7,
      explication: "La visite v7 porte sur un souvenir qui n'existe pas dans le musée.",
    },
    { genre: 'doublon', visite: v7 },
  ]);
  expect(controle.totalCorrige).toBe(1);
});

test('laisse inchangés le tableau reçu et ses visites', () => {
  const visites = Object.freeze([
    Object.freeze({ ...v2 }),
    Object.freeze({ ...v1 }),
    Object.freeze({ ...v2 }),
  ]);
  controler(visites, connus);
  expect(visites).toEqual([v2, v1, v2]);
});
