import type { Salle, Souvenir } from '../../core/index.ts';

/**
 * Où chaque trait flotte dans la scène. Aucun calcul de rendu ici : ce module
 * ne connaît pas three.js et se teste seul.
 *
 * Le musée est une longue galerie : le temps court de gauche (2006) à droite
 * (2046), et chaque salle est une allée, de la plus proche à la plus lointaine.
 * Une allée vide existe quand même : son nom flotte, sa ligne de temps luit.
 */

export const ANNEE_DEBUT = 2006;
export const ANNEE_FIN = 2046;
/** Demi-longueur d'une allée, en unités de la scène. */
export const DEMI_LARGEUR = 10;
/** Écart minimal entre deux traits voisins d'une même allée. */
export const ECART_MIN = 2.6;
/** Distance entre deux allées, en profondeur. */
export const PAS_ALLEE = 1.9;

export interface Place {
  x: number;
  y: number;
  z: number;
}

export interface Allee {
  salle: string;
  /** Rang de l'allée, 0 pour la plus proche. */
  rang: number;
  y: number;
  z: number;
  /** Étendue occupée par les traits ; toute l'allée si elle est vide. */
  xMin: number;
  xMax: number;
  /** Identifiants des souvenirs de l'allée, dans l'ordre du temps. */
  souvenirs: string[];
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
    // Les allées lointaines sont un peu plus hautes, comme des gradins : on les
    // voit par-dessus les premières.
    const z = 4.5 - rang * PAS_ALLEE;
    const y = 1.3 + rang * 0.45;
    const siens = souvenirs
      .filter((s) => s.salle === salle.id)
      .sort((a, b) => a.annee - b.annee || a.id.localeCompare(b.id));
    const xs = espacer(siens.map((s) => abscisse(s.annee)));
    siens.forEach((s, i) => {
      const alea = hacher(s.id);
      places.set(s.id, {
        x: xs[i] ?? 0,
        // Un léger désordre : des traits suspendus, pas alignés au cordeau.
        y: y + (alea - 0.5) * 0.35,
        z: z + (hacher(`${s.id}/z`) - 0.5) * 0.5,
      });
    });
    return {
      salle: salle.id,
      rang,
      y,
      z,
      xMin: xs.length ? Math.min(...xs) : -DEMI_LARGEUR,
      xMax: xs.length ? Math.max(...xs) : DEMI_LARGEUR,
      souvenirs: siens.map((s) => s.id),
    };
  });
  return { places, allees };
}
