import { expect, test } from 'vitest';
import { natureDe } from '../nettete.ts';
import { SALLES } from './salles.ts';
import { SOUVENIRS } from './souvenirs.ts';
import { NB_POINTS } from './traits.ts';

test('les six salles ont des identifiants stables dans l’ordre du musée', () => {
  expect(SALLES.map(({ id }) => id)).toEqual([
    'soigner',
    'reparer',
    'explorer',
    'relier',
    'habiter',
    'cabinet',
  ]);
  for (const { nom, presentation } of SALLES) {
    expect(nom).not.toBe('');
    expect(presentation).not.toBe('');
  }
});

test('les souvenirs identifiables, triés et sourcés portent chacun un trait', () => {
  const identifiants = SOUVENIRS.map(({ id }) => id);
  expect(new Set(identifiants).size).toBe(SOUVENIRS.length);
  expect(SOUVENIRS.map(({ annee }) => annee)).toEqual(
    SOUVENIRS.map(({ annee }) => annee).sort((a, b) => a - b),
  );
  expect(new Set(SOUVENIRS.map(({ trait }) => JSON.stringify(trait))).size).toBe(SOUVENIRS.length);
  for (const souvenir of SOUVENIRS) {
    expect(souvenir.id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    expect(SALLES.some(({ id }) => id === souvenir.salle)).toBe(true);
    expect(Number.isInteger(souvenir.annee)).toBe(true);
    expect(souvenir.annee).toBeGreaterThanOrEqual(2006);
    expect(souvenir.annee).toBeLessThanOrEqual(2046);
    for (const champ of [souvenir.titre, souvenir.lieu, souvenir.qui, souvenir.evoque]) {
      expect(champ.trim()).not.toBe('');
    }
    expect(souvenir.cartel.startsWith('Je me souviens')).toBe(true);
    expect(
      souvenir.cartel.split(/[.!?]+/).filter((phrase) => phrase.trim()).length,
    ).toBeLessThanOrEqual(3);
    if (natureDe(souvenir) === 'archive') {
      expect(souvenir.source?.reference.trim()).toBeTruthy();
      expect(souvenir.source?.lien).toMatch(/^https?:\/\//);
      expect(souvenir.source?.consulteLe).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    } else {
      expect(souvenir.source).toBeUndefined();
    }
    expect(souvenir.trait).toHaveLength(NB_POINTS);
  }
});

// À activer avec le catalogue complet (T035).
test.skip('FR-002 : chaque salle expose au moins cinq souvenirs et le musée couvre 2006 à 2046', () => {
  for (const salle of SALLES) {
    const souvenirs = SOUVENIRS.filter(({ salle: id }) => id === salle.id);
    expect(souvenirs.length).toBeGreaterThanOrEqual(5);
    expect(souvenirs.map(natureDe)).toEqual(expect.arrayContaining(['archive', 'rapporte']));
  }
  expect(SOUVENIRS.map(({ annee }) => annee)).toEqual(expect.arrayContaining([2006, 2046]));
});
