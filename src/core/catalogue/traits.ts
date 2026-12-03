import type { Point } from '../types.ts';

export const NB_POINTS = 128;
const PAS_COURBE = 4096;
const TOUR = 2 * Math.PI;

function arrondir(valeur: number): number {
  return Math.round(valeur * 1000) / 1000 || 0;
}

function reechantillonner(points: readonly Point[]): Point[] {
  const premier = points[0];
  if (!premier) throw new RangeError('Un trait doit contenir au moins un point.');

  const segments: { debut: Point; fin: Point; longueur: number; cumul: number }[] = [];
  let total = 0;
  let echelle = Math.max(1, ...premier.map(Math.abs));
  let precedent = premier;
  for (const point of points.slice(1)) {
    const longueur = Math.hypot(
      point[0] - precedent[0],
      point[1] - precedent[1],
      point[2] - precedent[2],
    );
    if (longueur === 0) continue;
    total += longueur;
    segments.push({ debut: precedent, fin: point, longueur, cumul: total });
    echelle = Math.max(echelle, ...point.map(Math.abs));
    precedent = point;
  }

  let index = 0;
  return Array.from({ length: NB_POINTS }, (_, i): Point => {
    const cible = (i / (NB_POINTS - 1)) * total;
    let segment = segments[index];
    while (segment && segment.cumul < cible) {
      segment = segments[++index];
    }
    if (!segment)
      return premier.map((valeur) => arrondir(valeur / echelle)) as [number, number, number];
    const part = 1 - (segment.cumul - cible) / segment.longueur;
    const coordonnee = (axe: 0 | 1 | 2) =>
      arrondir((segment.debut[axe] + (segment.fin[axe] - segment.debut[axe]) * part) / echelle);
    return [coordonnee(0), coordonnee(1), coordonnee(2)];
  });
}

function courbe(pointA: (t: number) => Point): Point[] {
  return reechantillonner(Array.from({ length: PAS_COURBE + 1 }, (_, i) => pointA(i / PAS_COURBE)));
}

/** Le gazouillis décrit six tours autour de l'axe x et s'éteint en fin de trait. */
export function onde(amplitude = 0.72): Point[] {
  const pic = 0.88;
  const frequenceInitiale = 35 / 150;
  const acceleration = (1 - frequenceInitiale) / (2 * pic);
  const phaseAuPic = frequenceInitiale * pic + acceleration * pic * pic;
  const phaseTotale = phaseAuPic + 1 - pic;
  return courbe((t) => {
    const rayon =
      amplitude * (t <= pic ? 0.08 + 0.92 * (t / pic) ** 2.5 : ((1 - t) / (1 - pic)) ** 4);
    const phaseBrute =
      t <= pic ? frequenceInitiale * t + acceleration * t * t : phaseAuPic + t - pic;
    const phase = 6 * TOUR * (phaseBrute / phaseTotale);
    return [2 * t - 1, rayon * Math.sin(phase), rayon * Math.cos(phase)];
  });
}

export function helice(tours = 3, rayon = 0.7): Point[] {
  return courbe((t) => [
    rayon * Math.cos(TOUR * tours * t),
    2 * t - 1,
    rayon * Math.sin(TOUR * tours * t),
  ]);
}

export function spirale(tours = 3, rayon = 0.9): Point[] {
  return courbe((t) => [
    rayon * t * Math.cos(TOUR * tours * t),
    rayon * t * Math.sin(TOUR * tours * t),
    t - 0.5,
  ]);
}

export function orbite(rayon = 0.9, aplatissement = 0.55, inclinaison = Math.PI / 5): Point[] {
  return courbe((t) => {
    const hauteur = rayon * aplatissement * Math.sin(TOUR * t);
    return [
      rayon * Math.cos(TOUR * t),
      hauteur * Math.cos(inclinaison),
      hauteur * Math.sin(inclinaison),
    ];
  });
}

export function contour(points: readonly Point[]): Point[] {
  return reechantillonner(points);
}
