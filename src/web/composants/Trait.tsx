import { useEffect, useId, useMemo, useState } from 'react';
import { natureDe, type Point, type Souvenir } from '../../core/index.ts';

// Projection oblique : la profondeur (z) part vers le haut et la droite,
// à 30 degrés, réduite de moitié. Assez pour sentir le volume, sans calcul de caméra.
const FUITE_X = 0.5 * Math.cos(Math.PI / 6);
const FUITE_Y = 0.5 * Math.sin(Math.PI / 6);
const SOL = -1.08;
const RAYON_DEBUT = { petit: 0.08, moyen: 0.04, grand: 0.024 } as const;

function projeter(x: number, y: number, z: number): string {
  return `${(x + z * FUITE_X).toFixed(3)} ${(-y - z * FUITE_Y).toFixed(3)}`;
}

function chemin(points: readonly Point[], aplatir = false): string {
  return points
    .map(([x, y, z], i) => `${i ? 'L' : 'M'}${projeter(x, aplatir ? SOL : y, z)}`)
    .join('');
}

interface Props {
  souvenir: Souvenir;
  /** Part du trait dessinée, de 0 à 1. `null` si la mémoire est inconnue. */
  part: number | null;
  taille?: 'petit' | 'moyen' | 'grand';
  /** Si vrai, le trait est caché aux lecteurs d'écran (son sens est écrit à côté). */
  decoratif?: boolean;
}

/**
 * Le trait d'un souvenir en SVG : le tracé entier en pointillé pâle, et la part
 * encore nette en trait de lumière, toujours depuis le début.
 */
export function Trait({ souvenir, part, taille = 'moyen', decoratif = false }: Props) {
  // Les identifiants de React contiennent des signes que `url(#…)` n'aime pas.
  const id = `trait${useId().replace(/[^\w-]/g, '')}`;
  const nature = natureDe(souvenir);
  const d = useMemo(() => chemin(souvenir.trait), [souvenir.trait]);
  const ombre = useMemo(() => chemin(souvenir.trait, true), [souvenir.trait]);
  const debut = souvenir.trait[0];

  // Premier affichage à zéro, puis la part réelle : le trait se dessine.
  // Le CSS retire la transition si le visiteur demande moins d'animations.
  const [montre, setMontre] = useState(0);
  const cible = part ?? 0;
  useEffect(() => {
    const image = requestAnimationFrame(() => setMontre(cible));
    return () => cancelAnimationFrame(image);
  }, [cible]);

  // Avec `pathLength={1}`, un pixel CSS vaut toute la longueur du tracé.
  const dessin = { strokeDashoffset: `${1 - Math.min(1, Math.max(0, montre))}px` };
  const titre = `${id}-titre`;
  const halo = `${id}-halo`;

  const classe = `trait trait--${nature} trait--${taille}`;
  const cadre = '-1.5 -1.35 3 2.7';

  const dessinTrait = (
    <>
      <defs>
        <filter id={halo} x="-30%" y="-30%" width="160%" height="160%">
          <feGaussianBlur stdDeviation="0.035" />
        </filter>
      </defs>
      {taille !== 'petit' && <path className="trait__ombre" d={ombre} pathLength={1} />}
      <path className="trait__fantome" d={d} pathLength={1} />
      {part !== null && (
        <>
          <path
            className="trait__halo"
            d={d}
            pathLength={1}
            style={dessin}
            filter={taille === 'petit' ? undefined : `url(#${halo})`}
          />
          <path className="trait__lumiere" d={d} pathLength={1} style={dessin} />
        </>
      )}
      {debut && (
        <circle
          className="trait__debut"
          cx={debut[0] + debut[2] * FUITE_X}
          cy={-debut[1] - debut[2] * FUITE_Y}
          r={RAYON_DEBUT[taille]}
        />
      )}
    </>
  );

  if (decoratif) {
    return (
      <svg className={classe} viewBox={cadre} aria-hidden="true" focusable="false">
        {dessinTrait}
      </svg>
    );
  }
  return (
    <svg className={classe} viewBox={cadre} role="img" aria-labelledby={titre}>
      <title id={titre}>{souvenir.evoque}</title>
      {dessinTrait}
    </svg>
  );
}
