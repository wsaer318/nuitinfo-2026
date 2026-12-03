import { natureDe, type Souvenir } from '../../core/index.ts';

/** « archive » pour un fait réel, « rapporté » pour un souvenir du futur : écrit partout. */
export function Mention({ souvenir }: { souvenir: Souvenir }) {
  const nature = natureDe(souvenir);
  return (
    <span className={`mention mention--${nature}`}>
      {nature === 'archive' ? 'archive' : 'rapporté'}
    </span>
  );
}
