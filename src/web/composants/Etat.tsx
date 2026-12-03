import type { EtatSouvenir } from '../../core/index.ts';

export const MOTS_ETAT: Record<EtatSouvenir, string> = {
  net: 'net',
  voile: 'voilé',
  'presque-efface': 'presque effacé',
};

/** Le pictogramme double le mot ; il ne le remplace jamais. */
function Pictogramme({ etat }: { etat: EtatSouvenir | null }) {
  return (
    <svg className="etat__picto" viewBox="0 0 16 16" aria-hidden="true" focusable="false">
      {etat === 'net' && <circle cx="8" cy="8" r="5.5" fill="currentColor" />}
      {etat === 'voile' && (
        <>
          <circle cx="8" cy="8" r="5" fill="none" stroke="currentColor" strokeWidth="1.5" />
          <path d="M8 3a5 5 0 0 1 0 10z" fill="currentColor" />
        </>
      )}
      {etat === 'presque-efface' && (
        <circle
          cx="8"
          cy="8"
          r="5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          strokeDasharray="1.6 2.3"
        />
      )}
      {etat === null && (
        <path d="M4 8h8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      )}
    </svg>
  );
}

/** L'état d'un souvenir en toutes lettres, avec son pictogramme. */
export function Etat({ etat }: { etat: EtatSouvenir | null }) {
  return (
    <span className={`etat etat--${etat ?? 'inconnu'}`}>
      <Pictogramme etat={etat} />
      <span className="visuellement-cache">État : </span>
      {etat ? MOTS_ETAT[etat] : 'état indisponible'}
    </span>
  );
}
