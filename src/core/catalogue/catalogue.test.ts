import { expect, test } from 'vitest';
import { natureDe } from '../nettete.ts';
import { SALLES } from './salles.ts';
import { SOUVENIRS } from './souvenirs.ts';
import { NB_POINTS } from './traits.ts';

const phrases = new Intl.Segmenter('fr', { granularity: 'sentence' });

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
    expect(souvenir.id, souvenir.id).toMatch(
      new RegExp(`^[a-z0-9]+(?:-[a-z0-9]+)*-${souvenir.annee}$`),
    );
    expect(SALLES.some(({ id }) => id === souvenir.salle)).toBe(true);
    expect(Number.isInteger(souvenir.annee)).toBe(true);
    expect(souvenir.annee).toBeGreaterThanOrEqual(2006);
    expect(souvenir.annee).toBeLessThanOrEqual(2046);
    for (const champ of [souvenir.titre, souvenir.lieu, souvenir.qui, souvenir.evoque]) {
      expect(champ.trim()).not.toBe('');
    }
    expect(souvenir.titre.trim().split(/\s+/).length, souvenir.id).toBeLessThanOrEqual(8);
    expect(souvenir.cartel.startsWith('Je me souviens')).toBe(true);
    expect(Array.from(phrases.segment(souvenir.cartel)).length, souvenir.id).toBeLessThanOrEqual(3);
    expect(souvenir.cartel.length, souvenir.id).toBeLessThanOrEqual(420);
    if (natureDe(souvenir) === 'archive') {
      expect(souvenir.source, souvenir.id).toBeDefined();
      expect(souvenir.ancre, souvenir.id).toBeUndefined();
    } else {
      expect(souvenir.source, souvenir.id).toBeUndefined();
      if (souvenir.id !== 'visite-du-musee-2046') expect(souvenir.ancre, souvenir.id).toBeDefined();
    }
    const releve = souvenir.source ?? souvenir.ancre;
    if (releve) {
      expect(releve.reference.trim(), souvenir.id).not.toBe('');
      expect(releve.lien, souvenir.id).toMatch(/^https?:\/\//);
      expect(releve.consulteLe, souvenir.id).toBe('2026-12-03');
    }
    expect(souvenir.trait, souvenir.id).toHaveLength(NB_POINTS);
    expect(
      souvenir.trait.flat().every((coordonnee) => Math.abs(coordonnee) <= 1),
      souvenir.id,
    ).toBe(true);
    expect(new Set(souvenir.trait.map(([, , z]) => z)).size, souvenir.id).toBeGreaterThan(1);
  }
});

test('FR-002 : chaque salle expose au moins cinq souvenirs et le musée couvre 2006 à 2046', () => {
  for (const salle of SALLES) {
    const souvenirs = SOUVENIRS.filter(({ salle: id }) => id === salle.id);
    expect(souvenirs.length).toBeGreaterThanOrEqual(5);
    expect(souvenirs.map(natureDe)).toEqual(expect.arrayContaining(['archive', 'rapporte']));
  }
  expect(SOUVENIRS.map(({ annee }) => annee)).toEqual(expect.arrayContaining([2006, 2046]));
});

test('le souvenir de clôture est sans ancre et son trait revient à son départ', () => {
  const dernier = SOUVENIRS.at(-1);
  expect(dernier?.id).toBe('visite-du-musee-2046');
  expect(dernier?.ancre).toBeUndefined();
  expect(dernier?.trait.at(-1)).toEqual(dernier?.trait[0]);
});
