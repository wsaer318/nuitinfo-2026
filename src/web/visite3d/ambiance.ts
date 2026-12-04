/**
 * L'ambiance de la scène : le ciel, la galaxie de poussière qui dessine la rotonde,
 * les poussières qui flottent dans les allées, et le halo (bloom). Ce module ne
 * connaît pas three.js : il dit combien et où, la scène dessine.
 *
 * Vue d'en haut, la rotonde est une galaxie : le hall en est le noyau, les six
 * galeries en sont les bras. La poussière suit chaque galerie depuis le hall, puis
 * s'enroule un peu en s'éloignant ; elle passe de l'or (2006, près du hall) au
 * cyan (2046, au bout), comme la ligne du temps.
 */
import { DEBUT_GALERIE, FIN_GALERIE, hacher, RAYON_HALL } from './disposition.ts';
import type { NiveauScene } from './niveau.ts';

export interface ReglagesBloom {
  /** Force du halo ajouté. */
  force: number;
  /** Étalement du flou, de 0 à 1. */
  rayon: number;
  /** Luminance à partir de laquelle un pixel rayonne. */
  seuil: number;
  /** Le flou travaille sur une image divisée par ce nombre (en plus de la moitié de base). */
  diviseur: number;
}

export interface ReglagesAmbiance {
  /** Étoiles du ciel. */
  etoiles: number;
  /** Grains de la galaxie au sol. */
  galaxie: number;
  /** Poussières qui flottent dans les allées. */
  flottantes: number;
  /** Le halo plein écran, ou rien. */
  bloom: ReglagesBloom | null;
  /** Les poussières bougent-elles seules ? Jamais quand le visiteur demande moins d'animations. */
  anime: boolean;
}

const PAR_NIVEAU: Record<NiveauScene, Omit<ReglagesAmbiance, 'anime'>> = {
  grand: {
    etoiles: 2400,
    galaxie: 9000,
    flottantes: 1400,
    bloom: { force: 0.6, rayon: 0.45, seuil: 0.32, diviseur: 1 },
  },
  fluide: {
    etoiles: 1500,
    galaxie: 4000,
    flottantes: 600,
    bloom: { force: 0.45, rayon: 0.35, seuil: 0.36, diviseur: 2 },
  },
  diorama: { etoiles: 900, galaxie: 0, flottantes: 0, bloom: null },
};

/** Ce que chaque niveau de rendu peut se permettre. La galerie de pages n'a pas de scène. */
export function reglagesAmbiance(niveau: NiveauScene, mouvementReduit: boolean): ReglagesAmbiance {
  return { ...PAR_NIVEAU[niveau], anime: !mouvementReduit && niveau !== 'diorama' };
}

/** Le rayon au-delà duquel il n'y a plus de poussière. */
export const RAYON_GALAXIE = FIN_GALERIE + 4;
/** De combien un bras s'enroule entre le hall et le bout de sa galerie, en radians. */
export const ENROULEMENT = 0.32;

export interface Grain {
  x: number;
  y: number;
  z: number;
  /** Place dans le temps : 0 au hall (2006), 1 au bout (2046). Fixe la couleur. */
  temps: number;
  /** Éclat propre du grain, de 0 à 1. */
  eclat: number;
  /** Taille relative. */
  taille: number;
  /** Phase de la dérive et du scintillement. */
  phase: number;
}

/** Un nombre entre 0 et 1, toujours le même pour un grain. */
function alea(famille: string, i: number, k: number): number {
  return hacher(`${famille}/${i}/${k}`);
}

/** Un écart à peu près gaussien, centré sur 0, d'écart type ~1 : la somme de trois tirages. */
function ecart(famille: string, i: number, k: number): number {
  return (alea(famille, i, k) + alea(famille, i, k + 10) + alea(famille, i, k + 20) - 1.5) * 2;
}

/** L'angle d'un bras à la distance `r` du centre : il part de sa galerie et s'enroule. */
export function angleBras(angleGalerie: number, r: number): number {
  const loin = Math.max(0, (r - DEBUT_GALERIE) / (FIN_GALERIE - DEBUT_GALERIE));
  return angleGalerie + ENROULEMENT * loin ** 1.4;
}

/**
 * Les grains de la galaxie : un noyau autour du hall, un bras par galerie, et un
 * disque diffus entre les bras. Tout est tiré d'un hachage : la même galaxie à
 * chaque visite.
 */
export function galaxie(n: number, angles: readonly number[]): Grain[] {
  const grains: Grain[] = [];
  if (n <= 0) return grains;
  const bras = angles.length > 0 ? angles : [0];
  const nNoyau = Math.round(n * 0.14);
  const nDisque = Math.round(n * 0.16);
  const nBras = n - nNoyau - nDisque;

  for (let i = 0; i < nNoyau; i++) {
    // Le noyau : dense au centre, il déborde à peine du hall.
    const r = alea('noyau', i, 1) ** 1.8 * (RAYON_HALL + 0.8);
    const a = alea('noyau', i, 2) * Math.PI * 2;
    grains.push({
      x: Math.cos(a) * r,
      y: 0.04 + alea('noyau', i, 3) ** 2 * 0.9 * (1 - r / (RAYON_HALL + 1)),
      z: -Math.sin(a) * r,
      temps: 0,
      eclat: 0.45 + alea('noyau', i, 4) * 0.55,
      taille: 0.7 + alea('noyau', i, 5) * 0.8,
      phase: alea('noyau', i, 6),
    });
  }

  for (let i = 0; i < nBras; i++) {
    const angleGalerie = bras[i % bras.length] ?? 0;
    // Plus de grains près du hall, la traîne s'éclaircit vers le bout.
    const f = alea('bras', i, 1) ** 0.85;
    const r = RAYON_HALL * 0.7 + f * (RAYON_GALAXIE - RAYON_HALL * 0.7);
    // Le bras s'élargit en s'éloignant du noyau.
    const largeur = 0.55 + 1.5 * f;
    const a = angleBras(angleGalerie, r) + (ecart('bras', i, 2) * largeur) / Math.max(1, r);
    const temps = Math.min(1, Math.max(0, (r - DEBUT_GALERIE) / (FIN_GALERIE - DEBUT_GALERIE)));
    grains.push({
      x: Math.cos(a) * r,
      y: 0.03 + alea('bras', i, 3) ** 3 * 0.5,
      z: -Math.sin(a) * r,
      temps,
      eclat: (0.3 + alea('bras', i, 4) * 0.7) * (1 - 0.45 * f),
      taille: 0.6 + alea('bras', i, 5) * 0.9,
      phase: alea('bras', i, 6),
    });
  }

  for (let i = 0; i < nDisque; i++) {
    // Le disque : une brume de grains pâles entre les bras.
    const r = Math.sqrt(alea('disque', i, 1)) * RAYON_GALAXIE;
    const a = alea('disque', i, 2) * Math.PI * 2;
    grains.push({
      x: Math.cos(a) * r,
      y: 0.03 + alea('disque', i, 3) * 0.2,
      z: -Math.sin(a) * r,
      temps: Math.min(1, Math.max(0, (r - DEBUT_GALERIE) / (FIN_GALERIE - DEBUT_GALERIE))),
      eclat: 0.12 + alea('disque', i, 4) * 0.3,
      taille: 0.5 + alea('disque', i, 5) * 0.6,
      phase: alea('disque', i, 6),
    });
  }
  return grains;
}

/**
 * Les poussières qui flottent dans les allées, entre le sol et le haut des traits :
 * le long de chaque galerie, un peu plus nombreuses près du chemin.
 */
export function flottantes(n: number, angles: readonly number[]): Grain[] {
  const grains: Grain[] = [];
  const bras = angles.length > 0 ? angles : [0];
  for (let i = 0; i < n; i++) {
    const angle = bras[i % bras.length] ?? 0;
    const f = alea('flotte', i, 1);
    const r = RAYON_HALL * 0.6 + f * (FIN_GALERIE + 1.5 - RAYON_HALL * 0.6);
    // De part et d'autre de l'axe de la galerie, jusqu'à trois unités.
    const v = ecart('flotte', i, 2) * 1.6;
    const c = Math.cos(angle);
    const s = Math.sin(angle);
    grains.push({
      x: r * c + v * s,
      y: 0.25 + alea('flotte', i, 3) ** 1.3 * 3.6,
      z: -r * s + v * c,
      temps: Math.min(1, Math.max(0, (r - DEBUT_GALERIE) / (FIN_GALERIE - DEBUT_GALERIE))),
      eclat: 0.35 + alea('flotte', i, 4) * 0.65,
      taille: 0.7 + alea('flotte', i, 5) * 1.1,
      phase: alea('flotte', i, 6),
    });
  }
  return grains;
}
