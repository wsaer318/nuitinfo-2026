/**
 * Le bâtiment du musée, vu du dehors : un pavillon hexagonal de verre qui enveloppe
 * la rotonde. Ce module ne connaît pas three.js : il dit où sont les murs, la porte,
 * et comment se déroule l'entrée ; la scène dessine.
 *
 * Les six faces se placent entre les galeries, jamais au bout de l'une d'elles :
 * la porte s'ouvre sur un espace libre, et l'on marche droit vers le hall.
 */
import { FIN_GALERIE } from './disposition.ts';

/** Distance du centre au milieu d'une face : les arches du bout des galeries restent dedans. */
export const APOTHEME = FIN_GALERIE + 3.5;
/** Distance du centre à un angle du pavillon. */
export const RAYON_SOMMET = APOTHEME / Math.cos(Math.PI / 6);
/** Longueur d'une face. */
export const LONGUEUR_FACE = 2 * APOTHEME * Math.tan(Math.PI / 6);
/** Hauteur des murs de verre, jusqu'à la corniche. */
export const HAUTEUR_MUR = 7.5;
/** La porte : deux battants qui coulissent. */
export const LARGEUR_PORTE = 5;
export const HAUTEUR_PORTE = 4.4;

/**
 * Les angles des six faces, comme ceux des galeries (direction (cos, 0, −sin)) :
 * décalés d'un demi-pas, entre deux galeries.
 */
export function anglesFaces(): number[] {
  return Array.from({ length: 6 }, (_, i) => Math.PI / 6 + (i * Math.PI) / 3);
}

/** Ramène un angle entre −π et π. */
function ramener(angle: number): number {
  const tour = 2 * Math.PI;
  return angle - tour * Math.round(angle / tour);
}

/**
 * La face de la porte : celle que la caméra voit en arrivant, pour que l'entrée mène
 * à la salle de départ sans tour de manège. `angleCamera` est la direction où se tient
 * la caméra, vue du centre.
 */
export function faceEntree(angleCamera: number): number {
  let meilleure = Math.PI / 6;
  let ecart = Number.POSITIVE_INFINITY;
  for (const face of anglesFaces()) {
    const e = Math.abs(ramener(face - angleCamera));
    if (e < ecart) {
      ecart = e;
      meilleure = face;
    }
  }
  return meilleure;
}

/** Durées de l'entrée, en secondes. */
export const ENTREE = {
  /** La caméra attend que les portes commencent à s'ouvrir. */
  attente: 0.25,
  /** Les battants s'ouvrent. */
  ouverture: 0.7,
  /** Le bâtiment s'efface une fois la porte franchie. */
  effacementDebut: 1.3,
  effacementFin: 2.4,
} as const;

/** Durées de la sortie, en secondes. */
export const SORTIE = { apparition: 1, fermetureDebut: 1.2, fermetureFin: 2 } as const;

function borne(v: number): number {
  return Math.min(1, Math.max(0, v));
}

/** Un départ et une arrivée doux. */
function adoucir(v: number): number {
  return v * v * (3 - 2 * v);
}

export interface EtatPorte {
  /** De 0 (fermées) à 1 (grandes ouvertes). */
  portes: number;
  /** Opacité du bâtiment, de 0 (effacé) à 1. */
  coque: number;
  /** Le passage est fini : la caméra rejoint l'intérieur ou l'extérieur. */
  fini: boolean;
}

/** Ce que voit le visiteur au moment où une entrée ou une sortie commence. */
export type DepartPorte = Pick<EtatPorte, 'portes' | 'coque'>;

/** Dehors, portes closes : le départ d'une entrée ordinaire. */
export const FERME: DepartPorte = { portes: 0, coque: 1 };
/** Dedans, bâtiment effacé : le départ d'une sortie ordinaire. */
export const OUVERT: DepartPorte = { portes: 1, coque: 0 };

function mi(a: number, b: number, v: number): number {
  return a + (b - a) * v;
}

/**
 * Où en est l'entrée, `age` secondes après le bouton « Entrer ». Une sortie interrompue
 * laisse les portes et les vitres à mi-course : l'entrée repart de là, sans saut.
 */
export function entree(age: number, depart: DepartPorte = FERME): EtatPorte {
  const ouverture = adoucir(borne((age - ENTREE.attente) / ENTREE.ouverture));
  const effacement = adoucir(
    borne((age - ENTREE.effacementDebut) / (ENTREE.effacementFin - ENTREE.effacementDebut)),
  );
  return {
    portes: mi(depart.portes, 1, ouverture),
    coque: depart.coque * (1 - effacement),
    fini: age >= ENTREE.effacementFin,
  };
}

/** Où en est la sortie, `age` secondes après le bouton « Sortir » ; elle aussi repart de l'état courant. */
export function sortie(age: number, depart: DepartPorte = OUVERT): EtatPorte {
  const fermeture = adoucir(
    borne((age - SORTIE.fermetureDebut) / (SORTIE.fermetureFin - SORTIE.fermetureDebut)),
  );
  return {
    portes: depart.portes * (1 - fermeture),
    coque: mi(depart.coque, 1, adoucir(borne(age / SORTIE.apparition))),
    fini: age >= SORTIE.fermetureFin,
  };
}
