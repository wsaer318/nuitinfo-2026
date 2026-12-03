import { type CSSProperties, useEffect, useId, useMemo, useRef, useState } from 'react';
import { natureDe, type Point, type Souvenir } from '../../core/index.ts';
import { ecouterOndes } from './onde.ts';

// Projection oblique : la profondeur (z) part vers le haut et la droite,
// à 30 degrés, réduite de moitié. Assez pour sentir le volume, sans calcul de caméra.
const FUITE_X = 0.5 * Math.cos(Math.PI / 6);
const FUITE_Y = 0.5 * Math.sin(Math.PI / 6);
const SOL = -1.08;
const RAYON_DEBUT = { petit: 0.08, moyen: 0.04, grand: 0.024 } as const;
/** Vitesse de l'onde de ravivage sur la page, en pixels par milliseconde. */
const VITESSE_ONDE = 1.8;

type Point2 = readonly [number, number];

function projeter(x: number, y: number, z: number): Point2 {
  return [x + z * FUITE_X, -y - z * FUITE_Y];
}

function ecrire([x, y]: Point2): string {
  return `${x.toFixed(3)} ${y.toFixed(3)}`;
}

/**
 * Une courbe lisse qui passe par tous les points (Catmull-Rom, convertie en
 * courbes de Bézier cubiques) : le même trait que la scène 3D, sans angles.
 */
function chemin(points: readonly Point[], aplatir = false): string {
  const plan = points.map(([x, y, z]) => projeter(x, aplatir ? SOL : y, z));
  const premier = plan[0];
  if (!premier) return '';
  let d = `M${ecrire(premier)}`;
  for (let i = 0; i < plan.length - 1; i++) {
    const p1 = plan[i] ?? premier;
    const p2 = plan[i + 1] ?? p1;
    const p0 = plan[i - 1] ?? p1;
    const p3 = plan[i + 2] ?? p2;
    const c1: Point2 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
    const c2: Point2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
    d += `C${ecrire(c1)} ${ecrire(c2)} ${ecrire(p2)}`;
  }
  return d;
}

interface Props {
  souvenir: Souvenir;
  /** Part du trait dessinée, de 0 à 1. `null` si la mémoire est inconnue. */
  part: number | null;
  taille?: 'petit' | 'moyen' | 'grand';
  /** Si vrai, le trait est caché aux lecteurs d'écran (son sens est écrit à côté). */
  decoratif?: boolean;
  /**
   * Nom de transition de vue : le trait qui porte ce nom voyage d'une page à
   * l'autre. Un seul trait par page peut le porter.
   */
  nomTransition?: string;
}

/**
 * Le trait d'un souvenir en SVG : le tracé entier en pointillé pâle, et la part
 * encore nette en trait de lumière, toujours depuis le début.
 */
export function Trait({
  souvenir,
  part,
  taille = 'moyen',
  decoratif = false,
  nomTransition,
}: Props) {
  // Les identifiants de React contiennent des signes que `url(#…)` n'aime pas.
  const id = `trait${useId().replace(/[^\w-]/g, '')}`;
  const nature = natureDe(souvenir);
  const d = useMemo(() => chemin(souvenir.trait), [souvenir.trait]);
  const ombre = useMemo(() => chemin(souvenir.trait, true), [souvenir.trait]);
  const debut = souvenir.trait[0];
  const toile = useRef<SVGSVGElement>(null);

  // Premier affichage à zéro, puis la part réelle : le trait se dessine.
  // Le CSS retire la transition si le visiteur demande moins d'animations.
  const [montre, setMontre] = useState(0);
  const cible = part ?? 0;
  useEffect(() => {
    const image = requestAnimationFrame(() => setMontre(cible));
    return () => cancelAnimationFrame(image);
  }, [cible]);

  // L'onde d'un ravivage : le trait frémit quand elle passe sur lui.
  const [frisson, setFrisson] = useState<{ retard: number; n: number } | null>(null);
  useEffect(() => {
    let minuterie = 0;
    const arreter = ecouterOndes((onde) => {
      const rect = toile.current?.getBoundingClientRect();
      if (!rect || rect.width === 0) return;
      const distance = Math.hypot(
        rect.left + rect.width / 2 - onde.x,
        rect.top + rect.height / 2 - onde.y,
      );
      const retard = Math.min(1200, distance / VITESSE_ONDE);
      setFrisson((f) => ({ retard, n: (f?.n ?? 0) + 1 }));
      window.clearTimeout(minuterie);
      minuterie = window.setTimeout(() => setFrisson(null), retard + 1200);
    });
    return () => {
      arreter();
      window.clearTimeout(minuterie);
    };
  }, []);

  // Avec `pathLength={1}`, un pixel CSS vaut toute la longueur du tracé.
  const dessin = { strokeDashoffset: `${1 - Math.min(1, Math.max(0, montre))}px` };
  const titre = `${id}-titre`;
  const halo = `${id}-halo`;

  const classe = `trait trait--${nature} trait--${taille}${frisson ? ' trait--frisson' : ''}`;
  const cadre = '-1.5 -1.35 3 2.7';
  const style = {
    ...(nomTransition ? { viewTransitionName: nomTransition } : {}),
    ...(frisson ? { '--retard': `${Math.round(frisson.retard)}ms` } : {}),
  } as CSSProperties;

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
      <svg
        ref={toile}
        className={classe}
        style={style}
        viewBox={cadre}
        aria-hidden="true"
        focusable="false"
      >
        {dessinTrait}
      </svg>
    );
  }
  return (
    <svg
      ref={toile}
      className={classe}
      style={style}
      viewBox={cadre}
      role="img"
      aria-labelledby={titre}
    >
      <title id={titre}>{souvenir.evoque}</title>
      {dessinTrait}
    </svg>
  );
}
