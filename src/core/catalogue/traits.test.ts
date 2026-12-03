import { expect, test } from 'vitest';
import type { Point } from '../types.ts';
import { contour, helice, NB_POINTS, onde, orbite, plume, signal, spirale } from './traits.ts';

test.each([
  ['onde', onde()],
  ['signal', signal()],
  ['hélice', helice()],
  ['spirale', spirale()],
  ['orbite', orbite()],
  ['plume', plume('M -0.9 -0.5 C -0.4 0.9 0.4 0.9 0.9 -0.5 O 0 -0.5 0.45 0 -180')],
  [
    'contour',
    contour([
      [-1, -1, 0],
      [1, -1, 0],
      [1, 0, 0],
    ]),
  ],
] satisfies [string, Point[]][])('%s : 128 points bornés et arrondis', (_nom, points) => {
  expect(NB_POINTS).toBe(128);
  expect(points).toHaveLength(NB_POINTS);
  for (const valeur of points.flat()) {
    expect(Math.abs(valeur)).toBeLessThanOrEqual(1);
    expect(valeur * 1000).toBeCloseTo(Math.round(valeur * 1000), 8);
  }
});

test("le contour échantillonne la longueur d'arc et saute les doublons", () => {
  const debut: Point = [-1, 0, 0];
  const fin: Point = [1, 0, 0];
  const points = contour([debut, [-0.95, 0, 0], [-0.95, 0, 0], fin]);
  expect(points[0]).toEqual(debut);
  expect(points.at(-1)).toEqual(fin);
  for (const [i, point] of points.entries()) {
    expect(point[0]).toBeCloseTo(-1 + (2 * i) / (NB_POINTS - 1), 3);
  }
  expect(contour([fin, fin])).toEqual(Array.from({ length: NB_POINTS }, () => fin));
  expect(() => contour([])).toThrow(RangeError);
});

function auPlusPres(points: readonly Point[], cible: Point): number {
  return Math.min(
    ...points.map((p) => Math.hypot(p[0] - cible[0], p[1] - cible[1], p[2] - cible[2])),
  );
}

test('le contour arrondit ses angles, sauf sur un point doublé', () => {
  const angle: Point = [1, -1, 0];
  const arrondi = contour([[-1, -1, 0], angle, [1, 1, 0]]);
  expect(auPlusPres(arrondi, angle)).toBeGreaterThan(0.03);
  const vif = contour([[-1, -1, 0], angle, angle, [1, 1, 0]]);
  expect(auPlusPres(vif, angle)).toBeLessThan(0.02);
});

test('un contour fermé revient à son départ, arrondi lui aussi', () => {
  const coin: Point = [-1, -1, 0];
  const carre = contour([coin, [1, -1, 0], [1, 1, 0], [-1, 1, 0], coin]);
  expect(carre.at(-1)).toEqual(carre[0]);
  expect(auPlusPres(carre, coin)).toBeGreaterThan(0.03);
});

test("l'onde décrit six tours en 3D, s'amplifie puis s'éteint", () => {
  const points = onde();
  const rayons = points.map(([, y, z]) => Math.hypot(y, z));
  const pic = rayons.indexOf(Math.max(...rayons));
  expect(pic / (NB_POINTS - 1)).toBeGreaterThan(0.85);
  expect(pic / (NB_POINTS - 1)).toBeLessThan(0.91);
  expect(rayons.at(-1)).toBe(0);
  const passages = points
    .filter(([, y], i) => y < 0 && (points[i - 1]?.[1] ?? 0) >= 0)
    .map(([x]) => x);
  expect(passages).toHaveLength(6);
  const [premier, deuxieme, troisieme, quatrieme, cinquieme] = passages;
  expect.assert(premier !== undefined && deuxieme !== undefined);
  expect.assert(troisieme !== undefined && quatrieme !== undefined && cinquieme !== undefined);
  expect(deuxieme - premier).toBeGreaterThan(troisieme - deuxieme);
  expect(troisieme - deuxieme).toBeGreaterThan(quatrieme - troisieme);
  expect(quatrieme - troisieme).toBeGreaterThan(cinquieme - quatrieme);
});

test('la plume garde ses angles vifs : chaque coin reçoit un point', () => {
  const carre = plume('M -0.8 -0.8 L 0.8 -0.8 L 0.8 0.8 L -0.8 0.8 Z', 0);
  for (const coin of [
    [0.8, -0.8],
    [0.8, 0.8],
    [-0.8, 0.8],
  ] as const) {
    expect(auPlusPres(carre, [coin[0], coin[1], 0])).toBeLessThan(0.001);
  }
  expect(carre[0]).toEqual(carre.at(-1));
});

test('la plume suit ses courbes et ses arcs', () => {
  const cercle = plume('M 0.5 0 O 0 0 0.5 0 360', 0);
  for (const [x, y] of cercle) expect(Math.hypot(x, y)).toBeCloseTo(0.5, 2);
  // Points répartis le long du chemin : écarts presque égaux sur une courbe lisse.
  const pas = cercle.slice(1).map((p, i) => {
    const q = cercle[i] as Point;
    return Math.hypot(p[0] - q[0], p[1] - q[1]);
  });
  expect(Math.max(...pas) / Math.min(...pas)).toBeLessThan(1.2);
});

test('la plume bombe la feuille sans la sortir du cube', () => {
  const trait = plume('M -1 0 L 1 0', 0.4);
  const milieu = trait[Math.floor(NB_POINTS / 2)] as Point;
  expect(milieu[2]).toBeGreaterThan(0.15);
  for (const v of trait.flat()) expect(Math.abs(v)).toBeLessThanOrEqual(1);
});

test('un trait ne lève pas le crayon', () => {
  expect(() => plume('M 0 0 L 1 0 M 0 1 L 1 1')).toThrow(RangeError);
  expect(() => plume('L 1 0')).toThrow(RangeError);
});

test("le signal s'accélère et grandit, puis s'éteint à plat", () => {
  const points = signal();
  const hauteurs = points.map(([, y]) => Math.abs(y));
  const pic = hauteurs.indexOf(Math.max(...hauteurs));
  expect(pic / (NB_POINTS - 1)).toBeGreaterThan(0.5);
  expect(hauteurs.at(-1)).toBeLessThan(0.02);
  const passages = points
    .filter(([, y], i) => y < 0 && (points[i - 1]?.[1] ?? 0) >= 0)
    .map(([x]) => x);
  expect(passages.length).toBeGreaterThanOrEqual(7);
  const ecarts = passages.slice(1).map((x, i) => x - (passages[i] ?? 0));
  expect(ecarts.at(-1)).toBeLessThan((ecarts[0] ?? 0) / 2);
});

test('la plume refuse les chemins mal formés', () => {
  expect(() => plume('M 0 0 L 0.4 V 0.9')).toThrow(RangeError);
  expect(() => plume('M 0 0 L 0.4')).toThrow(RangeError);
  expect(() => plume('M 0 0 O 0 0 0.5 0 1e309')).toThrow(RangeError);
  expect(() => plume('M 0 0 O 0 0 0.5 0 5000')).toThrow(RangeError);
  expect(() => plume('M 0 0 L 1.5 0')).toThrow(RangeError);
  expect(() => plume('M 0 0 L 1 0', Number.NaN)).toThrow(RangeError);
  expect(() => signal(Number.NaN)).toThrow(RangeError);
});

test('une fermeture sur le départ ne casse pas la plume', () => {
  const trait = plume('M 0 0 L 1 0 L 0 0 Z');
  expect(trait).toHaveLength(NB_POINTS);
  expect(trait[0]?.slice(0, 2)).toEqual([0, 0]);
});

test('trop d’angles vifs : 128 points quand même, du départ à l’arrivée', () => {
  const zigzag = Array.from({ length: 130 }, (_, i) => `L ${(i + 1) / 131} ${i % 2}`).join(' ');
  const trait = plume(`M 0 0 ${zigzag}`);
  expect(trait).toHaveLength(NB_POINTS);
  expect(trait[0]?.slice(0, 2)).toEqual([0, 0]);
});
