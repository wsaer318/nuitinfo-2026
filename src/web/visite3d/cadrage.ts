import { DEMI_LARGEUR } from './disposition.ts';

/**
 * Les bornes du cadrage de la Scène. Aucun calcul de rendu ici : ce module ne
 * connaît pas three.js et se teste seul.
 *
 * Le visiteur ne tourne pas autour de la salle : il la fait défiler le long du
 * temps, comme une bande qu'on tire. La rotation n'est qu'une légère parallaxe,
 * qui revient de face dès qu'on lâche. Aucune suite de gestes ne doit mener à une
 * vue où les traits se superposent, où le fond passe devant, où la salle sort de
 * l'écran, ou d'où l'on traverse un trait.
 */

/** Parallaxe horizontale permise, en radians, de part et d'autre de la vue de face. */
export const LACET_MAX = 0.3;
/** Parallaxe verticale permise, en radians : une plage étroite. */
export const TANGAGE_MIN = -0.08;
export const TANGAGE_MAX = 0.12;
/** Approcher et reculer : bornes du facteur appliqué à la distance de cadrage. */
export const ZOOM_MIN = 0.6;
export const ZOOM_MAX = 1.5;
/**
 * Distance minimale entre la caméra et l'axe de la salle. Les traits flottent à
 * ±0,25 de l'axe et mesurent environ 1,2 de rayon : en deçà, on les traverserait.
 */
export const DISTANCE_MIN = 5;
/** Le retour élastique : vitesse de décroissance par seconde (95 % effacé en 0,45 s). */
export const RAPPEL = 6.5;
/** L'inertie du défilement : vitesse de décroissance par seconde. */
export const FREIN = 3.2;

export interface Gestes {
  /** Parallaxe horizontale, en radians. */
  lacet: number;
  /** Parallaxe verticale, en radians. */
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
    lacet: limiter(g.lacet, -LACET_MAX, LACET_MAX),
    tangage: limiter(g.tangage, TANGAGE_MIN, TANGAGE_MAX),
    zoom: limiter(Number.isFinite(g.zoom) ? g.zoom : 1, ZOOM_MIN, ZOOM_MAX),
    voyage: limiter(g.voyage, c.min, c.max),
  };
}

/** La distance réelle de la caméra : jamais assez près pour traverser un trait. */
export function distanceSure(distance: number): number {
  return Number.isFinite(distance) ? Math.max(DISTANCE_MIN, distance) : DISTANCE_MIN;
}

/** Le retour vers la vue de face, une fois le geste relâché. */
export function rappeler(valeur: number, dt: number): number {
  const v = valeur * Math.exp(-RAPPEL * Math.max(0, dt));
  return Math.abs(v) < 1e-4 ? 0 : v;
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
