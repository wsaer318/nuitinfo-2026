/**
 * Le niveau de rendu du seuil. Ce module est dans le lot initial : il ne doit
 * jamais importer three.js, seulement sonder l'appareil.
 */

export type Niveau = 'grand' | 'fluide' | 'diorama' | 'galerie';
export type NiveauScene = Exclude<Niveau, 'galerie'>;

/**
 * Limite entre un clic et un appui, en millisecondes. Sur « Maintenir pour raviver », un
 * clic plus court ravive tout de suite ; un appui plus long lâché avant la fin ne ravive pas.
 */
export const APPUI_INTERROMPU = 280;

export const NIVEAUX: readonly { id: Niveau; nom: string }[] = [
  { id: 'grand', nom: 'Grand spectacle' },
  { id: 'fluide', nom: 'Fluide' },
  { id: 'diorama', nom: 'Diorama' },
  { id: 'galerie', nom: 'Galerie de cartels' },
];

const ORDRE: readonly Niveau[] = ['grand', 'fluide', 'diorama', 'galerie'];
const CLE = 'remanence.niveau';

export function nomNiveau(niveau: Niveau): string {
  return NIVEAUX.find((n) => n.id === niveau)?.nom ?? niveau;
}

function estNiveau(valeur: unknown): valeur is Niveau {
  return typeof valeur === 'string' && (ORDRE as readonly string[]).includes(valeur);
}

/** Le choix fait par le visiteur, s'il en a fait un. */
export function lireChoix(): Niveau | null {
  try {
    const valeur = localStorage.getItem(CLE);
    return estNiveau(valeur) ? valeur : null;
  } catch {
    return null;
  }
}

export function ecrireChoix(niveau: Niveau): void {
  try {
    localStorage.setItem(CLE, niveau);
  } catch {
    // Stockage refusé : le choix vaut pour cette page seulement.
  }
}

/** Le cran en dessous, pour un appareil qui peine. */
export function cranSuivant(niveau: Niveau): Niveau {
  return ORDRE[ORDRE.indexOf(niveau) + 1] ?? 'galerie';
}

/** Images par seconde en dessous desquelles on descend d'un cran. */
export const SEUILS_FLUIDITE: Record<NiveauScene, number> = {
  grand: 45,
  fluide: 38,
  diorama: 20,
};

export function mouvementReduit(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

interface Sonde {
  /** three.js 0.187 demande WebGL 2. */
  webgl2: boolean;
  carte: string;
}

let sonde: Sonde | null = null;

/** Essaie WebGL 2 sur un canevas jetable, lit le nom de la carte, puis rend le contexte. */
export function sonderWebGL(): Sonde {
  if (sonde) return sonde;
  let webgl2 = false;
  let carte = '';
  try {
    const toile = document.createElement('canvas');
    const gl = toile.getContext('webgl2');
    if (gl) {
      webgl2 = true;
      try {
        carte = String(gl.getParameter(gl.RENDERER) ?? '');
        if (!carte || /webkit webgl/i.test(carte)) {
          const info = gl.getExtension('WEBGL_debug_renderer_info');
          if (info) carte = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL) ?? '');
        }
      } catch {
        carte = '';
      }
      gl.getExtension('WEBGL_lose_context')?.loseContext();
    }
  } catch {
    webgl2 = false;
  }
  sonde = { webgl2, carte };
  return sonde;
}

/** Le contexte graphique a été perdu pendant la visite : on ne le redemande plus. */
export function oublierWebGL(): void {
  sonde = { webgl2: false, carte: '' };
}

interface NavigateurDetaille extends Navigator {
  deviceMemory?: number;
  connection?: { saveData?: boolean };
}

/** Le niveau que l'appareil semble pouvoir tenir. La mesure de fluidité corrige ensuite. */
export function niveauConseille(): NiveauScene {
  const nav = navigator as NavigateurDetaille;
  const coeurs = nav.hardwareConcurrency || 4;
  const memoire = nav.deviceMemory ?? 8;
  const economie = nav.connection?.saveData === true;
  const carte = sonderWebGL().carte.toLowerCase();
  let tactile = false;
  try {
    tactile = window.matchMedia('(pointer: coarse)').matches;
  } catch {
    tactile = false;
  }

  if (/swiftshader|llvmpipe|software|basic render/.test(carte)) return 'diorama';
  if (economie || memoire <= 2 || coeurs <= 2) return 'diorama';
  if (tactile || memoire <= 4 || /mali|adreno|powervr|apple gpu|videocore/.test(carte)) {
    return 'fluide';
  }
  return 'grand';
}
