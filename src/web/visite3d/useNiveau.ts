import {
  createContext,
  createElement,
  type ReactNode,
  useCallback,
  useContext,
  useState,
} from 'react';
import {
  cranSuivant,
  ecrireChoix,
  lireChoix,
  mouvementReduit,
  type Niveau,
  niveauConseille,
  oublierWebGL,
  SEUILS_FLUIDITE,
  sonderWebGL,
} from './niveau.ts';

export interface Rendu {
  niveau: Niveau;
  /** Vrai si le visiteur a choisi lui-même : le musée ne change plus rien. */
  manuel: boolean;
  /** WebGL 2 est-il là ? Sans lui, il n'y a que la galerie. */
  webgl: boolean;
  /** Moins d'animations : demandé au système, ou dans les réglages du musée. */
  reduit: boolean;
  /** Moins d'animations demandé dans les réglages du musée. */
  calme: boolean;
}

const CLE_CALME = 'remanence.calme';

function lireCalme(): boolean {
  try {
    return localStorage.getItem(CLE_CALME) === '1';
  } catch {
    return false;
  }
}

function initial(): Rendu {
  const calme = lireCalme();
  const systeme = mouvementReduit();
  const reduit = systeme || calme;
  const webgl = sonderWebGL().webgl2;
  const choix = lireChoix();
  if (!webgl) return { niveau: 'galerie', manuel: choix !== null, webgl, reduit, calme };
  if (choix) return { niveau: choix, manuel: true, webgl, reduit, calme };
  if (systeme) return { niveau: 'galerie', manuel: false, webgl, reduit, calme };
  return { niveau: niveauConseille(), manuel: false, webgl, reduit, calme };
}

/** Le niveau de rendu de la Scène : choisi d'après l'appareil, corrigé par la mesure, ou par le visiteur. */
export function useNiveau() {
  const [rendu, setRendu] = useState<Rendu>(initial);

  /** Choix du visiteur : gardé, et plus jamais modifié automatiquement. */
  const choisir = useCallback((niveau: Niveau) => {
    ecrireChoix(niveau);
    setRendu((r) => ({ ...r, niveau, manuel: true }));
  }, []);

  /** Dernier recours : même à la plus basse définition, l'appareil peine ; un cran plus bas. */
  const mesurer = useCallback((images: number) => {
    setRendu((r) => {
      if (r.manuel || r.niveau === 'galerie') return r;
      return images < SEUILS_FLUIDITE[r.niveau] ? { ...r, niveau: cranSuivant(r.niveau) } : r;
    });
  }, []);

  /** Contexte graphique perdu, ou scène impossible : la galerie, sans message d'erreur. */
  const perdre = useCallback(() => {
    oublierWebGL();
    setRendu((r) => ({ ...r, niveau: 'galerie', webgl: false }));
  }, []);

  /** Moins d'animations, demandé dans les réglages : gardé d'une visite à l'autre. */
  const calmer = useCallback((calme: boolean) => {
    try {
      localStorage.setItem(CLE_CALME, calme ? '1' : '0');
    } catch {
      // Stockage refusé : le réglage vaut pour cette page seulement.
    }
    setRendu((r) => ({ ...r, calme, reduit: mouvementReduit() || calme }));
  }, []);

  return { ...rendu, choisir, mesurer, perdre, calmer, conseille: niveauConseille };
}

export type RenduMusee = ReturnType<typeof useNiveau>;

const Contexte = createContext<RenduMusee | null>(null);

/** Un seul réglage du rendu pour tout le site : la barre du haut le montre, la Scène l'applique. */
export function FournisseurRendu({ children }: { children: ReactNode }) {
  const rendu = useNiveau();
  return createElement(Contexte.Provider, { value: rendu }, children);
}

export function useRendu(): RenduMusee {
  const rendu = useContext(Contexte);
  if (!rendu) throw new Error('useRendu hors de FournisseurRendu');
  return rendu;
}
