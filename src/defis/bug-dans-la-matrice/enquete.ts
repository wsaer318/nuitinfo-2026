export const CHAMPS = {
  cartel: 'le cartel',
  lieu: 'le lieu',
  qui: 'la ligne « qui »',
} as const;

export type Champ = keyof typeof CHAMPS;

export interface Incoherence {
  numero: number;
  souvenir: string;
  champ: Champ;
  indice: string;
  explication: string;
}

export const INCOHERENCES: readonly Incoherence[] = [
  {
    numero: 1,
    souvenir: 'aires-protegees-kunming-montreal-2034',
    champ: 'cartel',
    indice: 'Un tiers ou une moitié : quelle proportion reste-t-elle ?',
    explication:
      'Le titre annonce « près d’un tiers de la planète protégé », tandis que le cartel dit « presque la moitié ».',
  },
  {
    numero: 2,
    souvenir: 'dragonfly-sur-titan-2035',
    champ: 'lieu',
    indice: 'Le même ciel, pas la même planète.',
    explication:
      'Le titre et le cartel parlent de Titan, mais la ligne « lieu » indique désormais Mars.',
  },
  {
    numero: 3,
    souvenir: 'premiere-vague-lisa-2037',
    champ: 'cartel',
    indice: 'Comptez les sommets.',
    explication:
      'Quatre satellites sont annoncés alors que le texte les rassemble pour former un triangle.',
  },
  {
    numero: 4,
    souvenir: 'visite-du-musee-2046',
    champ: 'cartel',
    indice: 'Deux dates pour une seule visite.',
    explication: 'L’année affichée est 2046, mais le cartel dit que le musée a été visité en 2045.',
  },
  {
    numero: 5,
    souvenir: 'generation-sans-cancer-du-col-2044',
    champ: 'qui',
    indice: 'Les bonnes institutions, le mauvais rendez-vous.',
    explication:
      'Une Assemblée mondiale des sports remplace l’Assemblée mondiale de la santé dans un souvenir sur la santé.',
  },
];

export function verifier(souvenir: string, champ: Champ): Incoherence | null {
  return (
    INCOHERENCES.find(
      (incoherence) => incoherence.souvenir === souvenir && incoherence.champ === champ,
    ) ?? null
  );
}

export function progression(trouvees: readonly number[]): {
  trouvees: number;
  total: number;
  finie: boolean;
} {
  const nombresConnus = new Set(
    trouvees.filter((numero) => INCOHERENCES.some((incoherence) => incoherence.numero === numero)),
  );

  return {
    trouvees: nombresConnus.size,
    total: INCOHERENCES.length,
    finie: nombresConnus.size === INCOHERENCES.length,
  };
}

export function prochainIndice(trouvees: readonly number[]): string | null {
  const nombresTrouves = new Set(trouvees);
  const suivante = INCOHERENCES.find((incoherence) => !nombresTrouves.has(incoherence.numero));
  return suivante?.indice ?? null;
}
