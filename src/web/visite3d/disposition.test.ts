import { describe, expect, it } from 'vitest';
import type { IdSalle, Salle, Souvenir } from '../../core/index.ts';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  abscisse,
  angleGalerie,
  DEBUT_GALERIE,
  DEMI_LARGEUR,
  disposer,
  ECART_MIN,
  espacer,
  FIN_GALERIE,
  MILIEU_GALERIE,
  RAYON_HALL,
  versMonde,
} from './disposition.ts';

function faux(id: string, salle: IdSalle, annee: number): Souvenir {
  return {
    id,
    salle,
    annee,
    titre: id,
    lieu: '',
    qui: '',
    cartel: 'Je me souviens.',
    trait: [
      [0, 0, 0],
      [1, 1, 1],
    ],
    evoque: '',
  };
}

describe('disposition de la scène', () => {
  it('range le temps de gauche à droite', () => {
    expect(abscisse(2006)).toBe(-DEMI_LARGEUR);
    expect(abscisse(2046)).toBe(DEMI_LARGEUR);
    expect(abscisse(2026)).toBeCloseTo(0);
    expect(abscisse(1990)).toBe(-DEMI_LARGEUR);
  });

  it('écarte les traits trop proches sans sortir de l’allée', () => {
    const xs = espacer([0, 0, 0, 0.1, 6.9, 7, 7]);
    for (let i = 1; i < xs.length; i++) {
      expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeGreaterThanOrEqual(ECART_MIN - 1e-9);
    }
    for (const x of xs) {
      expect(Math.abs(x)).toBeLessThanOrEqual(DEMI_LARGEUR + 1e-9);
    }
  });

  it('fait tenir une allée trop pleine en resserrant l’écart', () => {
    const xs = espacer(Array.from({ length: 20 }, () => 0));
    expect(xs[0]).toBeCloseTo(-DEMI_LARGEUR);
    expect(xs.at(-1)).toBeCloseTo(DEMI_LARGEUR);
  });

  it('place chaque souvenir du catalogue et garde les salles vides', () => {
    const { places, allees } = disposer(SOUVENIRS, SALLES);
    expect(allees).toHaveLength(SALLES.length);
    for (const s of SOUVENIRS) expect(places.has(s.id)).toBe(true);
  });

  it('range les six galeries en étoile autour du hall, 2006 près du centre', () => {
    const { places, allees } = disposer(SOUVENIRS, SALLES);
    const angles = allees.map((a) => a.angle);
    expect(new Set(angles).size).toBe(SALLES.length);
    for (const s of SOUVENIRS) {
      const p = places.get(s.id);
      expect.assert(p);
      const r = Math.hypot(p.x, p.z);
      // Chaque trait reste dans sa galerie, hors du hall.
      expect(r).toBeGreaterThan(RAYON_HALL);
      expect(r).toBeLessThanOrEqual(FIN_GALERIE + 0.5);
      // La position dans le musée est bien celle de la galerie.
      const allee = allees.find((a) => a.salle === s.salle);
      expect.assert(allee);
      const attendu = versMonde(allee.angle, p.u, 0, p.y);
      expect(Math.hypot(attendu.x - p.x, attendu.z - p.z)).toBeLessThan(0.3);
    }
    // Plus tôt dans le temps, plus près du hall.
    const gal = allees.find((a) => a.souvenirs.length > 1);
    expect.assert(gal);
    const rayons = gal.souvenirs.map((id) => {
      const p = places.get(id);
      return p ? Math.hypot(p.x, p.z) : Number.NaN;
    });
    expect(rayons[0]).toBeLessThan(rayons.at(-1) ?? 0);
  });

  it('passe du repère de la galerie à celui du musée', () => {
    expect(versMonde(0, 0).x).toBeCloseTo(MILIEU_GALERIE);
    expect(versMonde(0, 0).z).toBeCloseTo(0);
    const quart = versMonde(Math.PI / 2, -DEMI_LARGEUR);
    expect(quart.x).toBeCloseTo(0);
    expect(quart.z).toBeCloseTo(-DEBUT_GALERIE);
    expect(angleGalerie(3, 6)).toBeCloseTo(Math.PI);
  });

  it('tient avec quarante souvenirs', () => {
    const salles: readonly Salle[] = SALLES;
    const ids = salles.map((s) => s.id);
    const souvenirs = Array.from({ length: 40 }, (_, i) =>
      faux(`s${i}`, ids[i % ids.length] ?? 'soigner', 2006 + ((i * 7) % 41)),
    );
    const { places, allees } = disposer(souvenirs, salles);
    expect(places.size).toBe(40);
    for (const allee of allees) {
      const xs = allee.souvenirs.map((id) => places.get(id)?.u ?? Number.NaN);
      for (let i = 1; i < xs.length; i++) {
        expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeGreaterThanOrEqual(ECART_MIN - 1e-9);
      }
    }
  });
});
