import { expect, test } from 'vitest';
import { lireDemande } from './decisions.ts';

const demande = { cas: 'cas-1', choix: 'accepte', motif: 'doublon-avere' };

test('accepte les champs valides et écarte les champs supplémentaires', () => {
  expect(lireDemande({ ...demande, texte: 'Commentaire libre' })).toEqual(demande);
});

test.each([
  null,
  'texte',
  { ...demande, choix: 'inconnu' },
  { ...demande, motif: 'inconnu' },
  { ...demande, motif: 'toString' },
  { ...demande, cas: 1 },
  { ...demande, motif: 'faux-positif' },
  { ...demande, motif: 'journal-a-relire' },
  { ...demande, choix: 'a-verifier', motif: 'doublon-avere' },
])('refuse la demande invalide %j', (corps) => {
  expect(lireDemande(corps)).toBeNull();
});

test('accepte les deux motifs de « à vérifier »', () => {
  for (const motif of ['journal-a-relire', 'faux-positif']) {
    expect(lireDemande({ ...demande, choix: 'a-verifier', motif })).not.toBeNull();
  }
});
