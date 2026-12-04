import { describe, expect, it } from 'vitest';
import {
  APOTHEME,
  anglesFaces,
  ENTREE,
  entree,
  faceEntree,
  HAUTEUR_MUR,
  HAUTEUR_PORTE,
  LARGEUR_PORTE,
  LONGUEUR_FACE,
  SORTIE,
  sortie,
} from './batiment.ts';
import { angleGalerie, DEMI_CHEMIN, FIN_GALERIE } from './disposition.ts';

const GALERIES = Array.from({ length: 6 }, (_, rang) => angleGalerie(rang, 6));

function ecartAngle(a: number, b: number): number {
  const tour = 2 * Math.PI;
  const d = a - b;
  return Math.abs(d - tour * Math.round(d / tour));
}

describe('le bâtiment du musée', () => {
  it('enveloppe toutes les galeries, arches du bout comprises', () => {
    // L'arche du bout est à 1 unité après la fin de la galerie, large du chemin.
    expect(APOTHEME).toBeGreaterThan(Math.hypot(FIN_GALERIE + 1, DEMI_CHEMIN) + 0.5);
  });

  it('pose chaque face entre deux galeries, jamais au bout de l’une', () => {
    for (const face of anglesFaces()) {
      const plusProche = Math.min(...GALERIES.map((g) => ecartAngle(face, g)));
      expect(plusProche).toBeCloseTo(Math.PI / 6);
    }
  });

  it('a une porte qui tient dans sa face et sous la corniche', () => {
    expect(LARGEUR_PORTE).toBeLessThan(LONGUEUR_FACE / 2);
    expect(HAUTEUR_PORTE).toBeLessThan(HAUTEUR_MUR);
  });

  it('ouvre la face la plus proche du regard', () => {
    for (const face of anglesFaces()) {
      expect(faceEntree(face + 0.2)).toBeCloseTo(face);
      expect(faceEntree(face - 0.2 + 2 * Math.PI)).toBeCloseTo(face);
    }
  });
});

describe("l'entrée et la sortie", () => {
  it('ouvre les portes, puis efface le bâtiment une fois la porte franchie', () => {
    expect(entree(0)).toEqual({ portes: 0, coque: 1, fini: false });
    const ouvertes = entree(ENTREE.attente + ENTREE.ouverture);
    expect(ouvertes.portes).toBe(1);
    expect(ouvertes.coque).toBe(1);
    expect(entree(ENTREE.effacementFin)).toEqual({ portes: 1, coque: 0, fini: true });
  });

  it('fait réapparaître le bâtiment, puis referme les portes', () => {
    expect(sortie(0)).toEqual({ portes: 1, coque: 0, fini: false });
    expect(sortie(1).coque).toBe(1);
    expect(sortie(1).portes).toBe(1);
    expect(sortie(2)).toEqual({ portes: 0, coque: 1, fini: true });
  });

  it('repart de l’état courant quand on change d’avis en chemin', () => {
    // Sortie interrompue : vitres à moitié revenues, portes encore ouvertes.
    const miSortie = sortie(SORTIE.apparition / 2);
    const retour = entree(0, miSortie);
    expect(retour.portes).toBeCloseTo(miSortie.portes);
    expect(retour.coque).toBeCloseTo(miSortie.coque);
    expect(entree(ENTREE.effacementFin, miSortie)).toEqual({ portes: 1, coque: 0, fini: true });

    // Entrée interrompue : portes entrouvertes, bâtiment encore là.
    const miEntree = entree(ENTREE.attente + ENTREE.ouverture / 2);
    const demiTour = sortie(0, miEntree);
    expect(demiTour.portes).toBeCloseTo(miEntree.portes);
    expect(demiTour.coque).toBeCloseTo(miEntree.coque);
    expect(sortie(SORTIE.fermetureFin, miEntree)).toEqual({ portes: 0, coque: 1, fini: true });
  });
});
