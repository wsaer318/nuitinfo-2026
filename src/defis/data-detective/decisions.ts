export const CHOIX = ['accepte', 'a-verifier'] as const;
export type Choix = (typeof CHOIX)[number];

/** Le motif se choisit dans une liste. */
export const MOTIFS = {
  'doublon-avere': 'La même visite est bien enregistrée deux fois.',
  'journal-a-relire': 'Je veux relire le journal avant de corriger.',
  'faux-positif': 'Ce sont deux visites différentes.',
} as const;
export type Motif = keyof typeof MOTIFS;

/** Les motifs qui vont avec chaque choix : une décision ne se contredit pas. */
export const MOTIFS_PAR_CHOIX: Record<Choix, readonly Motif[]> = {
  accepte: ['doublon-avere'],
  'a-verifier': ['journal-a-relire', 'faux-positif'],
};

export interface Decision {
  cas: string;
  souvenir: string;
  choix: Choix;
  motif: Motif;
  quand: number;
  initial: number;
  corrige: number;
}

export function lireDemande(corps: unknown): { cas: string; choix: Choix; motif: Motif } | null {
  if (
    !corps ||
    typeof corps !== 'object' ||
    Array.isArray(corps) ||
    !('cas' in corps) ||
    !('choix' in corps) ||
    !('motif' in corps)
  ) {
    return null;
  }

  const { cas, choix, motif } = corps;
  const choixValide = CHOIX.find((valeur) => valeur === choix);
  if (typeof cas !== 'string' || !choixValide || !estMotif(motif)) return null;

  if (!MOTIFS_PAR_CHOIX[choixValide].includes(motif)) return null;

  return { cas, choix: choixValide, motif };
}

function estMotif(motif: unknown): motif is Motif {
  return typeof motif === 'string' && Object.hasOwn(MOTIFS, motif);
}
