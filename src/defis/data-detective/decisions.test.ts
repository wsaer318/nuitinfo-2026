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
])('refuse la demande invalide %j', (corps) => {
  expect(lireDemande(corps)).toBeNull();
});
