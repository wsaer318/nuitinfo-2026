import type { CSSProperties } from 'react';
import { natureDe, SOUVENIRS, type Souvenir } from '../../core/index.ts';

const DEBUT = 2006;
const FIN = 2046;
const AUJOURD_HUI = 2026;

function position(annee: number): string {
  return `${(((annee - DEBUT) / (FIN - DEBUT)) * 100).toFixed(2)}%`;
}

function situer(annee: number): string {
  const ecart = annee - AUJOURD_HUI;
  if (ecart === 0) return 'cette année';
  if (ecart < 0) return ecart === -1 ? 'il y a un an' : `il y a ${-ecart} ans`;
  return ecart === 1 ? 'dans un an' : `dans ${ecart} ans`;
}

/**
 * La place du souvenir sur la frise du musée, de 2006 à 2046 : l'archive avant 2026, le
 * rapporté après. Les autres souvenirs y sont de simples points ; la phrase dit l'essentiel.
 */
export function Frise({ souvenir }: { souvenir: Souvenir }) {
  const nature = natureDe(souvenir);
  const annees = [...new Set(SOUVENIRS.map((s) => s.annee))];
  const ici = position(souvenir.annee);
  return (
    <div className={`frise frise--${nature}`}>
      <p className="visuellement-cache">
        Sur la frise du musée, de {DEBUT} à {FIN} : {souvenir.annee}, {situer(souvenir.annee)}.
      </p>
      <div className="frise__ligne" aria-hidden="true">
        <span className="frise__passe" style={{ width: position(AUJOURD_HUI) }} />
        <span className="frise__avenir" style={{ left: position(AUJOURD_HUI) }} />
        {annees.map((annee) => (
          <span key={annee} className="frise__point" style={{ left: position(annee) }} />
        ))}
        <span className="frise__aujourdhui" style={{ left: position(AUJOURD_HUI) }} />
        <span className="frise__repere" style={{ left: ici, '--p': ici } as CSSProperties}>
          <span className="frise__annee">{souvenir.annee}</span>
        </span>
      </div>
      <div className="frise__bornes" aria-hidden="true">
        <span>{DEBUT}</span>
        <span className="frise__borne-milieu" style={{ left: position(AUJOURD_HUI) }}>
          {AUJOURD_HUI}
        </span>
        <span>{FIN}</span>
      </div>
    </div>
  );
}
