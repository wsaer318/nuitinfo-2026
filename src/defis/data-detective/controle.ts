import type { Visite } from '../../core/index.ts';

export interface Anomalie {
  genre: 'doublon' | 'souvenir-inconnu';
  visite: Visite;
  /** Une phrase en français, lisible par un visiteur. */
  explication: string;
}

export interface Controle {
  /** Le nombre de visites reçues : c'est ce que le site affiche. */
  total: number;
  anomalies: Anomalie[];
  /** Le total si l'on retire les anomalies. */
  totalCorrige: number;
}

export function controler(visites: readonly Visite[], idsConnus: ReadonlySet<string>): Controle {
  const idsVus = new Set<string>();
  const signaturesVues = new Set<string>();
  const anomalies: Anomalie[] = [];

  for (const visite of visites) {
    const signature = JSON.stringify([visite.souvenir, visite.quand, visite.provenance]);
    const doublon = idsVus.has(visite.id) || signaturesVues.has(signature);
    idsVus.add(visite.id);
    signaturesVues.add(signature);

    if (doublon) {
      anomalies.push({
        genre: 'doublon',
        visite,
        explication: `La visite ${visite.id} est enregistrée deux fois : elle ne doit compter qu'une fois.`,
      });
    } else if (!idsConnus.has(visite.souvenir)) {
      anomalies.push({
        genre: 'souvenir-inconnu',
        visite,
        explication: `La visite ${visite.id} porte sur un souvenir qui n'existe pas dans le musée.`,
      });
    }
  }

  return { total: visites.length, anomalies, totalCorrige: visites.length - anomalies.length };
}
