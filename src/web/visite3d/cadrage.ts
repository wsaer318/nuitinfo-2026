import { DEMI_LARGEUR } from './disposition.ts';

/**
 * Les bornes du cadrage de la Scène. Aucun calcul de rendu ici : ce module ne
 * connaît pas three.js et se teste seul.
 *
 * Le visiteur tourne librement autour de la salle, sur 360°, et la vue reste où il
 * l'a laissée. Pour que la salle se lise sous tous les angles, la caméra s'élève
 * quand elle passe sur le côté (les traits s'étagent au lieu de s'empiler) et
 * chaque trait se tourne vers le regard. Aucune suite de gestes ne doit mener à
 * une vue d'où l'on traverse un trait, ni sortir la salle de l'écran.
 */

/** Hauteur de vue que le visiteur ajoute ou retire, en radians. */
export const TANGAGE_MIN = -0.15;
export const TANGAGE_MAX = 0.8;
/** Élévation ajoutée quand la salle est vue par le côté, en radians. */
export const PLONGEE_DE_COTE = 0.42;
/** Recul ajouté quand la salle est vue par le côté : elle s'étire alors en profondeur. */
export const RECUL_DE_COTE = 0.5;
/** Approcher et reculer : bornes du facteur appliqué à la distance de cadrage. */
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 1.5;
/**
 * Distance minimale entre la caméra et l'axe de la salle. Les traits flottent à
 * ±0,25 de l'axe et mesurent environ 1,2 de rayon : en deçà, on les traverserait.
 */
export const DISTANCE_MIN = 5;
/** L'inertie du défilement : vitesse de décroissance par seconde. */
export const FREIN = 3.2;

export interface Gestes {
  /** Tour autour de la salle, en radians, sans borne : 0 est la vue de face. */
  lacet: number;
  /** Hauteur de vue ajoutée par le visiteur, en radians. */
  tangage: number;
  /** Facteur appliqué à la distance de cadrage. */
  zoom: number;
  /** Décalage de la vue le long de la salle, depuis son milieu, en unités de la scène. */
  voyage: number;
}

export const CADRAGE_PROPRE: Readonly<Gestes> = { lacet: 0, tangage: 0, zoom: 1, voyage: 0 };

export function limiter(v: number, min: number, max: number): number {
  if (!Number.isFinite(v)) return Math.min(max, Math.max(min, 0));
  return Math.min(max, Math.max(min, v));
}

/**
 * Jusqu'où la vue peut glisser le long de la salle, depuis son milieu. Le centre de
 * la vue reste sur les traits, et entre 2006 et 2046 ; la moitié au moins de l'écran
 * reste occupée par la salle.
 */
export function course(
  xMin: number,
  xMax: number,
  demiVisible: number,
): { min: number; max: number } {
  const milieu = (xMin + xMax) / 2;
  const demiSalle = Math.max(0, (xMax - xMin) / 2);
  const libre = Math.max(0, demiSalle - Math.max(0, demiVisible) * 0.5);
  // `|| 0` : jamais de −0, qui surprendrait une comparaison stricte.
  return {
    min: Math.min(0, Math.max(-libre, -DEMI_LARGEUR - milieu)) || 0,
    max: Math.max(0, Math.min(libre, DEMI_LARGEUR - milieu)) || 0,
  };
}

/** Ramène des gestes quelconques dans les bornes. */
export function borner(
  g: Gestes,
  salle: { xMin: number; xMax: number; demiVisible: number },
): Gestes {
  const c = course(salle.xMin, salle.xMax, salle.demiVisible);
  return {
    lacet: Number.isFinite(g.lacet) ? g.lacet : 0,
    tangage: limiter(g.tangage, TANGAGE_MIN, TANGAGE_MAX),
    zoom: limiter(Number.isFinite(g.zoom) ? g.zoom : 1, ZOOM_MIN, ZOOM_MAX),
    voyage: limiter(g.voyage, c.min, c.max),
  };
}

/** La distance réelle de la caméra : jamais assez près pour traverser un trait. */
export function distanceSure(distance: number): number {
  return Number.isFinite(distance) ? Math.max(DISTANCE_MIN, distance) : DISTANCE_MIN;
}

/** Le même angle, ramené entre −π et π : le chemin le plus court vers la vue de face. */
export function raccourcir(lacet: number): number {
  if (!Number.isFinite(lacet)) return 0;
  const tour = Math.PI * 2;
  const r = lacet - tour * Math.round(lacet / tour);
  return r || 0;
}

/** De combien la caméra s'élève selon le tour : rien de face ou de dos, le plus sur le côté. */
export function plongee(lacet: number): number {
  return Number.isFinite(lacet) ? PLONGEE_DE_COTE * Math.abs(Math.sin(lacet)) : 0;
}

/** Le facteur de recul selon le tour : 1 de face ou de dos, le plus grand sur le côté. */
export function recul(lacet: number): number {
  return Number.isFinite(lacet) ? 1 + RECUL_DE_COTE * Math.abs(Math.sin(lacet)) : 1;
}

/**
 * L'angle dont un trait pivote pour regarder la caméra. De face, il garde un léger
 * biais (la profondeur de l'allée) ; de dos, il est exactement retourné, jamais en miroir.
 */
export function faceAuRegard(lacet: number): number {
  return Number.isFinite(lacet) ? lacet - 0.15 * Math.sin(lacet) : 0;
}

/** Un pas d'inertie : la vue continue sur sa lancée, freine, et s'arrête net à une borne. */
export function glisser(
  voyage: number,
  vitesse: number,
  dt: number,
  bornes: { min: number; max: number },
): { voyage: number; vitesse: number } {
  const pas = Math.max(0, dt);
  const suivant = voyage + vitesse * pas;
  const borne = limiter(suivant, bornes.min, bornes.max);
  const freinee = vitesse * Math.exp(-FREIN * pas);
  return {
    voyage: borne,
    vitesse: borne !== suivant || Math.abs(freinee) < 0.01 ? 0 : freinee,
  };
}

/**
 * Les points de la frise, en pixels : chacun garde sa zone de clic (44 px) sans
 * chevaucher son voisin, et reste aussi près que possible de son année.
 */
export function espacerPoints(ideaux: readonly number[], largeur: number, zone = 44): number[] {
  const n = ideaux.length;
  if (n === 0) return [];
  const l = Math.max(0, largeur);
  const pas = n > 1 ? Math.min(zone, l / (n - 1)) : zone;
  const ordre = ideaux.map((x, i) => ({ x, i })).sort((a, b) => a.x - b.x || a.i - b.i);
  const xs = ordre.map((p, k) => Math.min(l - (n - 1 - k) * pas, Math.max(k * pas, p.x)));
  for (let k = 1; k < n; k++) xs[k] = Math.max(xs[k] ?? 0, (xs[k - 1] ?? 0) + pas);
  const resultat = new Array<number>(n);
  ordre.forEach((p, k) => {
    resultat[p.i] = xs[k] ?? 0;
  });
  return resultat;
}
