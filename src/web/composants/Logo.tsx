/**
 * Le signe de Rémanence : un seul trait de lumière, tracé d'un geste en cercle,
 * qui ne se referme pas. Sa fin se défait en trois points de plus en plus
 * petits : ce qui reste d'une lumière après qu'elle a disparu.
 *
 * Écrit à la main, sans police : il hérite de la couleur du texte (`currentColor`),
 * or sur la nuit, encre sur le papier. Le même dessin sert d'icône du site
 * (`index.html`) ; s'il change ici, le changer là aussi.
 */

export const TRACE_LOGO = 'M7 25C3 15 10 5 19 6C27 7 29 17 23 22';

/** Les points qui se détachent, du plus proche au plus lointain : [x, y, rayon]. */
export const POINTS_LOGO: readonly (readonly [number, number, number])[] = [
  [19.4, 24.6, 1.7],
  [15.6, 26.1, 1.25],
  [12.2, 26.7, 0.9],
];

interface Props {
  /** Le signe se dessine lui-même à l'arrivée. */
  anime?: boolean;
  className?: string;
  /** Nom à annoncer ; sans lui, le signe est décoratif. */
  titre?: string;
}

export function Logo({ anime = false, className, titre }: Props) {
  const classe = ['logo', anime ? 'logo--anime' : '', className ?? ''].filter(Boolean).join(' ');
  const dessin = (
    <>
      <path className="logo__trait" d={TRACE_LOGO} pathLength={1} />
      <circle className="logo__debut" cx={7} cy={25} r={2.3} />
      {POINTS_LOGO.map(([x, y, r], i) => (
        <circle
          key={`${x}-${y}`}
          className={`logo__point logo__point--${i + 1}`}
          cx={x}
          cy={y}
          r={r}
        />
      ))}
    </>
  );
  if (titre) {
    return (
      <svg className={classe} viewBox="0 0 32 32" role="img" aria-label={titre}>
        {dessin}
      </svg>
    );
  }
  return (
    <svg className={classe} viewBox="0 0 32 32" aria-hidden="true" focusable="false">
      {dessin}
    </svg>
  );
}
