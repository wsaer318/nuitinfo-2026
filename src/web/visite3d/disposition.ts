import type { Salle, Souvenir } from '../../core/index.ts';

/**
 * Où chaque trait flotte dans la scène. Aucun calcul de rendu ici : ce module
 * ne connaît pas three.js et se teste seul.
 *
 * Le musée est une rotonde : un hall rond au centre, et six galeries en étoile,
 * une par salle. Dans chaque galerie, le temps part du hall (2006) et va vers
 * le bout (2046). Une galerie vide existe quand même : son nom est gravé au sol,
 * sa ligne de temps luit.
 *
 * Deux repères. Celui d'une galerie : `u` court le long du temps, de
 * -DEMI_LARGEUR (2006) à +DEMI_LARGEUR (2046), et `v` s'écarte de son axe. Celui
 * du musée : x, y, z, le hall au centre. `versMonde` passe de l'un à l'autre.
 */

export const ANNEE_DEBUT = 2006;
export const ANNEE_FIN = 2046;
/** Demi-longueur d'une galerie, en unités de la scène. */
export const DEMI_LARGEUR = 8;
/** Écart minimal entre deux traits voisins d'une même galerie. */
export const ECART_MIN = 2.4;
/** Rayon du hall central. */
export const RAYON_HALL = 3.4;
/** Distance du centre à laquelle commence une galerie (2006). */
export const DEBUT_GALERIE = RAYON_HALL + 1.1;
/** Distance du centre au milieu d'une galerie (2026). */
export const MILIEU_GALERIE = DEBUT_GALERIE + DEMI_LARGEUR;
/** Distance du centre au bout d'une galerie (2046). */
export const FIN_GALERIE = DEBUT_GALERIE + 2 * DEMI_LARGEUR;
/** Demi-largeur du chemin d'une galerie, au sol. */
export const DEMI_CHEMIN = 1.7;
/** Hauteur du centre d'un trait. */
export const HAUTEUR_TRAIT = 1.75;

export interface Place {
  /** Position dans le musée. */
  x: number;
  y: number;
  z: number;
  /** Position le long de la galerie, de -DEMI_LARGEUR (2006) à +DEMI_LARGEUR (2046). */
  u: number;
}

export interface Allee {
  salle: string;
  /** Rang de la galerie autour du hall. */
  rang: number;
  /**
   * Orientation de la galerie, comme une rotation three.js autour de l'axe
   * vertical : la galerie part du hall dans la direction (cos, 0, -sin).
   */
  angle: number;
  /** Étendue occupée par les traits, le long de la galerie ; toute la galerie si elle est vide. */
  xMin: number;
  xMax: number;
  /** Identifiants des souvenirs de la galerie, dans l'ordre du temps. */
  souvenirs: string[];
}

/** Du repère d'une galerie au repère du musée. */
export function versMonde(
  angle: number,
  u: number,
  v = 0,
  y = HAUTEUR_TRAIT,
): { x: number; y: number; z: number } {
  const r = MILIEU_GALERIE + u;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  return { x: r * c + v * s, y, z: -r * s + v * c };
}

/** L'angle de la galerie de rang `rang` : six branches, la première vers la droite. */
export function angleGalerie(rang: number, nombre: number): number {
  return (rang / Math.max(1, nombre)) * 2 * Math.PI;
}

export interface Disposition {
  places: Map<string, Place>;
  allees: Allee[];
}

/** Un nombre entre 0 et 1, toujours le même pour un même texte. */
export function hacher(texte: string): number {
  let h = 2166136261;
  for (const signe of texte) {
    h ^= signe.codePointAt(0) ?? 0;
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0) / 4294967295;
}

/** L'abscisse d'une année : 2006 à gauche, 2046 à droite, 2026 au milieu. */
export function abscisse(annee: number): number {
  const t =
    (Math.min(ANNEE_FIN, Math.max(ANNEE_DEBUT, annee)) - ANNEE_DEBUT) / (ANNEE_FIN - ANNEE_DEBUT);
  return -DEMI_LARGEUR + t * 2 * DEMI_LARGEUR;
}

/**
 * Écarte des abscisses triées pour qu'aucun trait n'en chevauche un autre, sans
 * sortir de l'allée. Chaque position reste aussi près que possible de son année.
 */
export function espacer(
  ideales: readonly number[],
  ecart = ECART_MIN,
  demi = DEMI_LARGEUR,
): number[] {
  const n = ideales.length;
  if (n === 0) return [];
  // Si l'allée est trop pleine, l'écart se resserre pour tout faire tenir.
  const pas = n > 1 ? Math.min(ecart, (2 * demi) / (n - 1)) : ecart;
  // Chaque trait garde de la place pour ceux qui le précèdent et le suivent.
  const xs = ideales.map((x, i) =>
    Math.min(demi - (n - 1 - i) * pas, Math.max(-demi + i * pas, x)),
  );
  for (let i = 1; i < n; i++) {
    const precedent = xs[i - 1] ?? -demi;
    xs[i] = Math.max(xs[i] ?? 0, precedent + pas);
  }
  return xs;
}

export function disposer(souvenirs: readonly Souvenir[], salles: readonly Salle[]): Disposition {
  const places = new Map<string, Place>();
  const allees = salles.map((salle, rang): Allee => {
    const angle = angleGalerie(rang, salles.length);
    const siens = souvenirs
      .filter((s) => s.salle === salle.id)
      .sort((a, b) => a.annee - b.annee || a.id.localeCompare(b.id));
    const xs = espacer(siens.map((s) => abscisse(s.annee)));
    siens.forEach((s, i) => {
      const u = xs[i] ?? 0;
      // Un léger désordre : des traits suspendus, pas alignés au cordeau.
      const v = (hacher(`${s.id}/z`) - 0.5) * 0.5;
      const y = HAUTEUR_TRAIT + (hacher(s.id) - 0.5) * 0.12;
      places.set(s.id, { ...versMonde(angle, u, v, y), u });
    });
    return {
      salle: salle.id,
      rang,
      angle,
      xMin: xs.length ? Math.min(...xs) : -DEMI_LARGEUR,
      xMax: xs.length ? Math.max(...xs) : DEMI_LARGEUR,
      souvenirs: siens.map((s) => s.id),
    };
  });
  return { places, allees };
}
