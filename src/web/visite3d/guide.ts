import type { Salle, Souvenir } from '../../core/index.ts';

/**
 * La visite guidée : un trajet de 2006 à 2046, dans l'ordre du temps, toutes salles
 * confondues. Rien de three.js ni de React ici : ce module dit où en est la visite et
 * ce qu'il faut montrer ; la Scène et la page en pages s'y conforment.
 *
 * La visite commence dehors, sur le parvis, et la caméra suit un chemin continu
 * (travelling.ts) : elle passe les portes, puis va de souvenir en souvenir sans jamais
 * sauter. Trois phases :
 * - `trajet` : le chemin jusqu'au souvenir suivant (depuis le dehors pour le premier) ;
 * - `approche` : un souvenir de près, le temps de lire son cartel ;
 * - `retour` : après le dernier souvenir, on recule jusqu'au bord de l'atrium.
 */

export interface Etape {
  id: string;
  salle: string;
  annee: number;
  titre: string;
  /** Le cartel : sa longueur règle le temps de lecture. */
  cartel: string;
  /** La durée du trajet qui mène à ce souvenir (ms), si le chemin est connu. */
  trajet?: number;
}

export type Phase = 'trajet' | 'approche' | 'retour';
export type Statut = 'arretee' | 'en_cours' | 'en_pause' | 'finie';

export interface EtatGuide {
  statut: Statut;
  /** Rang de l'étape courante, de 0 à `etapes.length - 1`. */
  rang: number;
  phase: Phase;
  /** Temps déjà passé dans la phase courante, en millisecondes. */
  ecoule: number;
}

/** Ce que la Scène doit montrer : un souvenir de près, ou une salle en entier. */
export interface Vue {
  salle: string;
  souvenir: string | null;
}

/** Un trajet dont le chemin n'est pas connu. */
export const DUREE_TRAJET = 5000;
/** Le recul final, après le dernier souvenir. */
export const DUREE_RETOUR = 7000;
/** Le temps de lecture d'un cartel : un socle, puis tant par signe, entre deux bornes. */
export const LECTURE_MIN = 8000;
export const LECTURE_MAX = 20000;
const LECTURE_SOCLE = 3000;
const LECTURE_PAR_SIGNE = 45;

export const ARRETEE: EtatGuide = { statut: 'arretee', rang: 0, phase: 'trajet', ecoule: 0 };

/**
 * L'ordre du trajet : les souvenirs par année, toutes salles confondues, de 2006 à 2046.
 * À année égale, la salle qui vient la première dans le musée, puis l'identifiant :
 * l'ordre ne change pas d'une visite à l'autre. Un souvenir hors des salles est écarté.
 */
export function etapesGuidee(souvenirs: readonly Souvenir[], salles: readonly Salle[]): Etape[] {
  const rangs = new Map(salles.map((salle, rang) => [salle.id, rang]));
  return souvenirs
    .filter((s) => rangs.has(s.salle))
    .sort(
      (a, b) =>
        a.annee - b.annee ||
        (rangs.get(a.salle) ?? 0) - (rangs.get(b.salle) ?? 0) ||
        a.id.localeCompare(b.id),
    )
    .map((s) => ({ id: s.id, salle: s.salle, annee: s.annee, titre: s.titre, cartel: s.cartel }));
}

/** Le temps passé devant un souvenir. */
export function dureeLecture(etape: Etape): number {
  const brute = LECTURE_SOCLE + LECTURE_PAR_SIGNE * etape.cartel.length;
  return Math.min(LECTURE_MAX, Math.max(LECTURE_MIN, brute));
}

/** La durée d'une phase de l'étape `rang`. */
export function dureePhase(etapes: readonly Etape[], rang: number, phase: Phase): number {
  if (phase === 'retour') return DUREE_RETOUR;
  const etape = etapes[rang];
  if (!etape) return 0;
  return phase === 'trajet' ? (etape.trajet ?? DUREE_TRAJET) : dureeLecture(etape);
}

/** On entre dans une salle : au départ, et à chaque changement de salle. */
export function entreDansSalle(etapes: readonly Etape[], rang: number): boolean {
  if (rang === 0) return true;
  return etapes[rang]?.salle !== etapes[rang - 1]?.salle;
}

/** La durée totale du trajet, sans pause. */
export function dureeTotale(etapes: readonly Etape[]): number {
  let total = etapes.length > 0 ? DUREE_RETOUR : 0;
  etapes.forEach((_, rang) => {
    total += dureePhase(etapes, rang, 'trajet') + dureePhase(etapes, rang, 'approche');
  });
  return total;
}

function premierePhase(sansTransit: boolean): Phase {
  return sansTransit ? 'approche' : 'trajet';
}

/**
 * Lance la visite au début, devant le musée. `sansTransit` (mouvement réduit) : pas de
 * trajet animé, on arrive directement devant le souvenir.
 */
export function demarrer(etapes: readonly Etape[], sansTransit = false): EtatGuide {
  if (etapes.length === 0) return { ...ARRETEE, statut: 'finie' };
  return { statut: 'en_cours', rang: 0, phase: premierePhase(sansTransit), ecoule: 0 };
}

export function pause(etat: EtatGuide): EtatGuide {
  return etat.statut === 'en_cours' ? { ...etat, statut: 'en_pause' } : etat;
}

export function reprendre(etat: EtatGuide): EtatGuide {
  return etat.statut === 'en_pause' ? { ...etat, statut: 'en_cours' } : etat;
}

export function quitter(): EtatGuide {
  return ARRETEE;
}

/**
 * Passe au souvenir suivant, sans attendre. Pendant un trajet, le souvenir suivant est
 * celui vers lequel on va : on y arrive tout de suite. Après le dernier,
 * la visite est finie. La pause est gardée : on avance d'un pas, sans relancer le trajet.
 */
export function suivant(etat: EtatGuide, etapes: readonly Etape[], sansTransit = false): EtatGuide {
  if (etat.statut === 'arretee' || etat.statut === 'finie') return etat;
  if (etat.phase === 'trajet') return { ...etat, phase: 'approche', ecoule: 0 };
  const rang = etat.rang + 1;
  if (etat.phase === 'retour' || rang >= etapes.length) {
    return { statut: 'finie', rang: etapes.length - 1, phase: 'retour', ecoule: 0 };
  }
  return { ...etat, rang, phase: premierePhase(sansTransit), ecoule: 0 };
}

/**
 * Le trajet avance de `ms` millisecondes, sans jamais franchir plus d'une phase : après
 * un long silence (onglet en arrière-plan, appareil en veille), on passe à la phase
 * suivante, qui commence au début. Aucun cartel n'est sauté sans avoir été montré.
 */
export function avancer(etat: EtatGuide, etapes: readonly Etape[], ms: number): EtatGuide {
  if (etat.statut !== 'en_cours' || !(ms > 0)) return etat;
  const ecoule = etat.ecoule + ms;
  if (ecoule < dureePhase(etapes, etat.rang, etat.phase)) return { ...etat, ecoule };
  if (etat.phase === 'trajet') return { ...etat, phase: 'approche', ecoule: 0 };
  if (etat.phase === 'retour') return { ...etat, statut: 'finie', ecoule: 0 };
  if (etat.rang + 1 >= etapes.length) return { ...etat, phase: 'retour', ecoule: 0 };
  const rang = etat.rang + 1;
  return { ...etat, rang, phase: premierePhase(false), ecoule: 0 };
}

/** Le temps passé dans la phase, sans la terminer : une pause garde le souvenir en cours. */
export function retenir(etat: EtatGuide, etapes: readonly Etape[], ms: number): EtatGuide {
  if (etat.statut !== 'en_cours' || !(ms > 0)) return etat;
  const duree = dureePhase(etapes, etat.rang, etat.phase);
  return { ...etat, ecoule: Math.min(etat.ecoule + ms, Math.max(0, duree - 1)) };
}

/** Le temps qu'il reste avant la prochaine phase, en millisecondes. */
export function restant(etat: EtatGuide, etapes: readonly Etape[]): number {
  return Math.max(0, dureePhase(etapes, etat.rang, etat.phase) - etat.ecoule);
}

/** Ce que la Scène doit montrer ; `null` quand la visite est arrêtée. */
export function vue(etat: EtatGuide, etapes: readonly Etape[]): Vue | null {
  if (etat.statut === 'arretee') return null;
  const etape = etapes[etat.rang];
  if (!etape) return null;
  if (etat.statut === 'finie' || etat.phase !== 'approche') {
    return { salle: etape.salle, souvenir: null };
  }
  return { salle: etape.salle, souvenir: etape.id };
}
