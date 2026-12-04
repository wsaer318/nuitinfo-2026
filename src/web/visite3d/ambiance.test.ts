import { describe, expect, it } from 'vitest';
import {
  angleBras,
  ENROULEMENT,
  flottantes,
  galaxie,
  RAYON_GALAXIE,
  reglagesAmbiance,
} from './ambiance.ts';
import { angleGalerie, DEBUT_GALERIE, FIN_GALERIE } from './disposition.ts';

const ANGLES = Array.from({ length: 6 }, (_, rang) => angleGalerie(rang, 6));

describe("l'ambiance selon le niveau de rendu", () => {
  it('donne le plein en grand spectacle, moins en fluide, rien de lourd en diorama', () => {
    const grand = reglagesAmbiance('grand', false);
    const fluide = reglagesAmbiance('fluide', false);
    const diorama = reglagesAmbiance('diorama', false);
    expect(grand.bloom).not.toBeNull();
    expect(fluide.bloom).not.toBeNull();
    expect(fluide.bloom?.force ?? 0).toBeLessThan(grand.bloom?.force ?? 0);
    expect(fluide.galaxie).toBeLessThan(grand.galaxie);
    expect(fluide.flottantes).toBeLessThan(grand.flottantes);
    expect(diorama.bloom).toBeNull();
    expect(diorama.galaxie).toBe(0);
    expect(diorama.flottantes).toBe(0);
    // Le ciel reste à tous les niveaux : il ne coûte presque rien.
    expect(diorama.etoiles).toBeGreaterThan(0);
  });

  it("ne fait rien bouger seul quand le visiteur demande moins d'animations", () => {
    expect(reglagesAmbiance('grand', true).anime).toBe(false);
    expect(reglagesAmbiance('fluide', true).anime).toBe(false);
    expect(reglagesAmbiance('grand', false).anime).toBe(true);
  });
});

describe('la galaxie de la rotonde', () => {
  it('tire le nombre de grains demandé, toujours les mêmes', () => {
    const a = galaxie(3000, ANGLES);
    expect(a).toHaveLength(3000);
    expect(galaxie(3000, ANGLES)).toEqual(a);
    expect(galaxie(0, ANGLES)).toEqual([]);
  });

  it('reste au sol et dans le disque du musée', () => {
    for (const g of galaxie(3000, ANGLES)) {
      expect(Math.hypot(g.x, g.z)).toBeLessThanOrEqual(RAYON_GALAXIE + 1e-6);
      expect(g.y).toBeGreaterThan(0);
      expect(g.y).toBeLessThan(1.2);
      expect(g.temps).toBeGreaterThanOrEqual(0);
      expect(g.temps).toBeLessThanOrEqual(1);
    }
  });

  it('fait partir chaque bras de sa galerie, puis l’enroule', () => {
    for (const angle of ANGLES) {
      expect(angleBras(angle, DEBUT_GALERIE)).toBeCloseTo(angle);
      expect(angleBras(angle, FIN_GALERIE)).toBeCloseTo(angle + ENROULEMENT);
    }
  });

  it('suit le temps : or près du hall, cyan au bout', () => {
    const grains = galaxie(4000, ANGLES);
    const pres = grains.filter((g) => Math.hypot(g.x, g.z) < DEBUT_GALERIE);
    const loin = grains.filter((g) => Math.hypot(g.x, g.z) > FIN_GALERIE - 1);
    expect(pres.every((g) => g.temps === 0)).toBe(true);
    expect(loin.every((g) => g.temps > 0.9)).toBe(true);
  });
});

describe('les poussières des allées', () => {
  it('flottent entre le sol et le haut des traits', () => {
    const grains = flottantes(600, ANGLES);
    expect(grains).toHaveLength(600);
    for (const g of grains) {
      expect(g.y).toBeGreaterThan(0.2);
      expect(g.y).toBeLessThan(4);
    }
  });
});
