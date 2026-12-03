import type { Visite } from '../../core/index.ts';
import { type Controle, controler } from './controle.ts';

export interface Cas {
  id: string;
  souvenir: string;
  titre: string;
  /** Vrai si le musée n'avait aucune visite : les visites sont alors des exemples. */
  exemple: boolean;
  visites: Visite[];
  controle: Controle;
}

export function fabriquerCas(
  id: string,
  souvenir: { id: string; titre: string },
  visitesReelles: readonly Visite[],
  idsConnus: ReadonlySet<string>,
): Cas {
  const exemple = visitesReelles.length === 0;
  const visites = exemple
    ? [1000, 2000, 3000].map(
        (quand, index): Visite => ({
          id: `exemple-${index + 1}`,
          souvenir: souvenir.id,
          quand,
          provenance: 'pages',
        }),
      )
    : visitesReelles.map((visite) => ({ ...visite }));
  const derniere = visites.at(-1);
  if (derniere) visites.push({ ...derniere });

  return {
    id,
    souvenir: souvenir.id,
    titre: souvenir.titre,
    exemple,
    visites,
    controle: controler(visites, idsConnus),
  };
}
