import type { EtatSouvenir, Memoire, Nature, Situation, Souvenir } from './types.ts';

const HEURE = 60 * 60 * 1000;

export function natureDe(souvenir: Souvenir): Nature {
  return souvenir.annee <= 2026 ? 'archive' : 'rapporte';
}

export function partDessinee(nature: Nature, depuis: number, maintenant: number): number {
  const heures = Math.max(0, (maintenant - depuis) / HEURE);
  const plancher = nature === 'archive' ? 0.2 : 0.08;
  if (heures <= 12) return 1 - 0.25 * (heures / 12);
  if (heures < 72) return 0.75 - (0.75 - 0.35) * ((heures - 12) / 60);
  if (heures < 120) return 0.35 - (0.35 - plancher) * ((heures - 72) / 48);
  return plancher;
}

export function etatDe(depuis: number, maintenant: number): EtatSouvenir {
  const duree = maintenant - depuis;
  if (duree < 12 * HEURE) return 'net';
  if (duree < 72 * HEURE) return 'voile';
  return 'presque-efface';
}

export function situationDe(souvenir: Souvenir, memoire: Memoire, maintenant: number): Situation {
  const releve = memoire.souvenirs[souvenir.id];
  const dernierRavivage = releve?.dernierRavivage ?? null;
  const depuis = dernierRavivage ?? memoire.ouvertLe;
  return {
    dernierRavivage,
    ravivages: releve?.ravivages ?? 0,
    nettete: partDessinee(natureDe(souvenir), depuis, maintenant),
    etat: etatDe(depuis, maintenant),
  };
}
