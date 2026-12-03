import type { Musee, Visite } from '../../core/index.ts';

export const REGLE =
  'Un ravivage accepté ajoute une visite au journal et 1 au compteur du souvenir. ' +
  'La même session ne compte qu’une fois par souvenir en dix minutes.';

export interface Ligne {
  souvenir: string;
  titre: string;
  ravivages: number;
}

export interface Resultat {
  regle: string;
  classement: Ligne[];
  premier: (Ligne & { visites: Visite[] }) | null;
}

export function resultat(musee: Musee, n = 5): Resultat {
  const { souvenirs } = musee.memoire();
  const classement = musee.souvenirs
    .map(({ id, titre }) => ({ souvenir: id, titre, ravivages: souvenirs[id]?.ravivages ?? 0 }))
    .filter(({ ravivages }) => ravivages > 0)
    .sort((a, b) => b.ravivages - a.ravivages || a.souvenir.localeCompare(b.souvenir))
    .slice(0, Math.max(0, n));
  const tete = classement[0];

  return {
    regle: REGLE,
    classement,
    premier: tete ? { ...tete, visites: musee.visites(tete.souvenir) } : null,
  };
}
