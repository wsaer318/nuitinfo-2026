import { natureDe, situationDe } from './nettete.ts';
import type { Memoire, Souvenir } from './types.ts';

export function plusMenaces(
  souvenirs: readonly Souvenir[],
  memoire: Memoire,
  maintenant: number,
  n: number,
): Souvenir[] {
  return souvenirs
    .map((souvenir) => ({
      souvenir,
      nettete: situationDe(souvenir, memoire, maintenant).nettete,
      rapporte: Number(natureDe(souvenir) === 'rapporte'),
      distance: Math.abs(souvenir.annee - 2026),
    }))
    .sort(
      (a, b) =>
        a.nettete - b.nettete ||
        b.rapporte - a.rapporte ||
        b.distance - a.distance ||
        a.souvenir.id.localeCompare(b.souvenir.id, 'fr'),
    )
    .slice(0, Math.max(0, n))
    .map(({ souvenir }) => souvenir);
}
