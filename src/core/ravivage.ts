import type { Provenance, Resultat } from './types.ts';

export const MINUTE = 60 * 1000;
export const DUREE_REPETITION = 10 * MINUTE;

export function estProvenance(valeur: unknown): valeur is Provenance {
  return (
    valeur === 'pages' || valeur === 'visite3d' || valeur === 'terminal' || valeur === 'assistant'
  );
}

export function deciderRavivage(cas: {
  connu: boolean;
  dernierDeLaSession: number | undefined;
  acceptesDansLaMinute: number;
  maintenant: number;
}): Resultat {
  if (!cas.connu) return 'inconnu';
  if (
    cas.dernierDeLaSession !== undefined &&
    cas.maintenant - cas.dernierDeLaSession < DUREE_REPETITION
  )
    return 'repete';
  if (cas.acceptesDansLaMinute >= 30) return 'sature';
  return 'accepte';
}
