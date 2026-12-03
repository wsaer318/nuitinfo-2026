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

/** Rayon des coudes d'un contour, dans le cube du trait (de -1 à 1). */
export const RAYON_COUDE = 0.14;
const PAS_COUDE = 12;

function egaux(a: Point, b: Point): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function vers(depuis: Point, cible: Point, distance: number): Point {
  const longueur = Math.hypot(cible[0] - depuis[0], cible[1] - depuis[1], cible[2] - depuis[2]);
  const part = longueur === 0 ? 0 : distance / longueur;
  return [
    depuis[0] + (cible[0] - depuis[0]) * part,
    depuis[1] + (cible[1] - depuis[1]) * part,
    depuis[2] + (cible[2] - depuis[2]) * part,
  ];
}

/** Le coude qui remplace le sommet `b`, entre les segments venant de `a` et allant vers `c`. */
function coude(a: Point, b: Point, c: Point, rayon: number): Point[] {
  const ab = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const bc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
  const r = Math.min(rayon, 0.45 * ab, 0.45 * bc);
  if (r <= 0) return [b];
  const entree = vers(b, a, r);
  const sortie = vers(b, c, r);
  // Courbe de Bézier quadratique : le sommet sert de point de contrôle.
  return Array.from({ length: PAS_COUDE + 1 }, (_, i): Point => {
    const t = i / PAS_COUDE;
    const u = 1 - t;
    return [
      u * u * entree[0] + 2 * u * t * b[0] + t * t * sortie[0],
      u * u * entree[1] + 2 * u * t * b[1] + t * t * sortie[1],
      u * u * entree[2] + 2 * u * t * b[2] + t * t * sortie[2],
    ];
  });
}

/**
 * Un trait dessiné point par point, comme un tube de néon qu'on plie : il passe
 * par chaque point, et chaque angle devient un coude arrondi. Un point écrit
 * deux fois de suite garde un angle vif. Un contour qui revient à son premier
 * point est fermé, et ce point-là est arrondi aussi.
 */
export function contour(points: readonly Point[], rayon = RAYON_COUDE): Point[] {
  const premier = points[0];
  if (!premier) throw new RangeError('Un trait doit contenir au moins un point.');
  const sommets: { point: Point; vif: boolean }[] = [];
  for (const point of points) {
    const dernier = sommets.at(-1);
    if (dernier && egaux(dernier.point, point)) dernier.vif = true;
    else sommets.push({ point, vif: false });
  }
  const n = sommets.length;
  const ferme = n > 3 && egaux(premier, points.at(-1) ?? premier) && !sommets[0]?.vif;
  if (n < 3) return reechantillonner(sommets.map((s) => s.point));

  const trace: Point[] = [];
  const sommet = (i: number) => (sommets[i] as { point: Point; vif: boolean }).point;
  if (ferme) {
    // Le départ est arrondi entre l'avant-dernier point et le deuxième.
    const debut = coude(sommet(n - 2), premier, sommet(1), rayon);
    trace.push(...debut.slice(Math.floor(debut.length / 2)));
  } else {
    trace.push(premier);
  }
  for (let i = 1; i < n - 1; i++) {
    const s = sommets[i] as { point: Point; vif: boolean };
    if (s.vif) trace.push(s.point);
    else trace.push(...coude(sommet(i - 1), s.point, sommet(i + 1), rayon));
  }
  if (ferme) {
    const fin = coude(sommet(n - 2), premier, sommet(1), rayon);
    trace.push(...fin.slice(0, Math.floor(fin.length / 2) + 1));
  } else {
    trace.push(sommet(n - 1));
  }
  return reechantillonner(trace);
}
