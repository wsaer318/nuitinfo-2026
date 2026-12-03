import { describe, expect, it } from 'vitest';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  borner,
  CADRAGE_PROPRE,
  course,
  DISTANCE_MIN,
  distanceSure,
  espacerPoints,
  faceAuRegard,
  glisser,
  PLONGEE_DE_COTE,
  plongee,
  RECUL_DE_COTE,
  raccourcir,
  recul,
  TANGAGE_MAX,
  TANGAGE_MIN,
  ZOOM_MAX,
  ZOOM_MIN,
} from './cadrage.ts';
import { DEMI_LARGEUR, disposer } from './disposition.ts';

const { allees } = disposer(SOUVENIRS, SALLES);

describe('borner', () => {
  it('laisse tourner librement autour de la salle, et écarte un angle absurde', () => {
    for (const lacet of [-50, -1.4, 0, 1.4, Math.PI, 50]) {
      const g = borner({ ...CADRAGE_PROPRE, lacet }, { xMin: -5, xMax: 5, demiVisible: 6 });
      expect(g.lacet).toBe(lacet);
    }
    const g = borner(
      { ...CADRAGE_PROPRE, lacet: Number.NaN },
      { xMin: -5, xMax: 5, demiVisible: 6 },
    );
    expect(g.lacet).toBe(0);
  });

  it('garde le tangage et le zoom dans leurs plages, même devant des valeurs absurdes', () => {
    for (const v of [-1e9, -1, 0, 1, 1e9, Number.NaN, Number.POSITIVE_INFINITY]) {
      const g = borner(
        { lacet: 0, tangage: v, zoom: v, voyage: 0 },
        { xMin: -5, xMax: 5, demiVisible: 6 },
      );
      expect(g.tangage).toBeGreaterThanOrEqual(TANGAGE_MIN);
      expect(g.tangage).toBeLessThanOrEqual(TANGAGE_MAX);
      expect(g.zoom).toBeGreaterThanOrEqual(ZOOM_MIN);
      expect(g.zoom).toBeLessThanOrEqual(ZOOM_MAX);
    }
  });

  it('garde le centre de la vue sur les traits de chaque salle, entre 2006 et 2046', () => {
    for (const allee of allees) {
      for (const demiVisible of [1, 3, 6, 12]) {
        for (const voyage of [-1e6, -20, 0, 20, 1e6]) {
          const g = borner(
            { ...CADRAGE_PROPRE, voyage },
            { xMin: allee.xMin, xMax: allee.xMax, demiVisible },
          );
          const centre = (allee.xMin + allee.xMax) / 2 + g.voyage;
          expect(centre).toBeGreaterThanOrEqual(Math.max(allee.xMin, -DEMI_LARGEUR) - 1e-9);
          expect(centre).toBeLessThanOrEqual(Math.min(allee.xMax, DEMI_LARGEUR) + 1e-9);
        }
      }
    }
  });

  it('ne fait pas glisser une salle qui tient déjà tout entière dans l’écran', () => {
    expect(course(-3, 3, 8)).toEqual({ min: 0, max: 0 });
  });

  it('laisse glisser une salle plus large que l’écran', () => {
    const c = course(-6, 6, 3);
    expect(c.min).toBeLessThan(0);
    expect(c.max).toBeGreaterThan(0);
  });
});

describe('distanceSure', () => {
  it('ne laisse jamais la caméra traverser un trait', () => {
    for (const d of [-10, 0, 1, 4.9, Number.NaN]) expect(distanceSure(d)).toBe(DISTANCE_MIN);
    expect(distanceSure(12)).toBe(12);
  });
});

describe('tourner autour de la salle', () => {
  it('revient de face par le chemin le plus court, même après plusieurs tours', () => {
    expect(raccourcir(0)).toBe(0);
    expect(raccourcir(Math.PI * 4)).toBeCloseTo(0, 9);
    expect(raccourcir(Math.PI * 2 + 0.5)).toBeCloseTo(0.5, 9);
    expect(raccourcir(-Math.PI * 6 - 0.5)).toBeCloseTo(-0.5, 9);
    expect(raccourcir(Number.NaN)).toBe(0);
    for (const a of [-40, -3.2, 3.2, 40])
      expect(Math.abs(raccourcir(a))).toBeLessThanOrEqual(Math.PI);
  });

  it('élève la caméra sur le côté, pas de face ni de dos', () => {
    expect(plongee(0)).toBe(0);
    expect(plongee(Math.PI)).toBeCloseTo(0, 9);
    expect(plongee(Math.PI / 2)).toBeCloseTo(PLONGEE_DE_COTE, 9);
    expect(plongee(-Math.PI / 2)).toBeCloseTo(PLONGEE_DE_COTE, 9);
    expect(recul(0)).toBe(1);
    expect(recul(Math.PI / 2)).toBeCloseTo(1 + RECUL_DE_COTE, 9);
    expect(recul(Number.NaN)).toBe(1);
  });

  it('tourne chaque trait vers le regard, sans jamais le montrer en miroir', () => {
    for (let lacet = -7; lacet <= 7; lacet += 0.1) {
      expect(Math.abs(faceAuRegard(lacet) - lacet)).toBeLessThanOrEqual(0.15 + 1e-9);
    }
    expect(faceAuRegard(Math.PI)).toBeCloseTo(Math.PI, 9);
  });
});

describe('glisser', () => {
  it('freine puis s’arrête, et s’arrête net à une borne', () => {
    let etat = { voyage: 0, vitesse: 40 };
    const bornes = { min: -2, max: 2 };
    for (let i = 0; i < 600; i++) etat = glisser(etat.voyage, etat.vitesse, 1 / 60, bornes);
    expect(etat.voyage).toBe(2);
    expect(etat.vitesse).toBe(0);
  });

  it('ne dépasse aucune borne, même avec un très grand pas', () => {
    const etat = glisser(0, -1e6, 10, { min: -3, max: 3 });
    expect(etat.voyage).toBe(-3);
  });
});

describe('espacerPoints', () => {
  it('écarte deux souvenirs de la même année d’au moins une zone de clic', () => {
    const xs = espacerPoints([100, 100, 300], 800);
    expect(Math.abs((xs[1] ?? 0) - (xs[0] ?? 0))).toBeGreaterThanOrEqual(44);
    expect(xs[2]).toBe(300);
  });

  it('garde l’ordre donné et reste dans la piste', () => {
    const xs = espacerPoints([0, 0, 0, 0, 0, 0, 0], 300);
    for (const x of xs) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(300);
    }
    for (let i = 1; i < xs.length; i++) {
      expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeGreaterThanOrEqual(44 - 1e-9);
    }
  });

  it('écarte les points de chaque salle réelle sur une piste de téléphone', () => {
    for (const allee of allees) {
      const ideaux = allee.souvenirs.map((id) => {
        const s = SOUVENIRS.find((x) => x.id === id);
        return (((s?.annee ?? 2006) - 2006) / 40) * 300;
      });
      const xs = [...espacerPoints(ideaux, 300)].sort((a, b) => a - b);
      for (let i = 1; i < xs.length; i++) {
        expect((xs[i] ?? 0) - (xs[i - 1] ?? 0)).toBeGreaterThanOrEqual(44 - 1e-9);
      }
    }
  });
});
