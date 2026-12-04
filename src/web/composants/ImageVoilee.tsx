import { type CSSProperties, useState } from 'react';
import type { ImageSouvenir } from '../../core/index.ts';

/** En dessous, le voile ne se verrait pas : on n'en pose aucun, et aucun bouton. */
const VOILE_MINIMUM = 0.02;

interface Props {
  image: ImageSouvenir;
  /** Part encore nette du souvenir, de 0 à 1. `null` si la mémoire est inconnue : pas de voile. */
  nettete: number | null;
}

function nomDeSource(lien: string): string {
  const hote = new URL(lien).hostname;
  if (hote === 'commons.wikimedia.org') return 'Wikimedia Commons';
  if (hote === 'esahubble.org') return 'ESA/Hubble';
  return hote;
}

/**
 * L'image d'un souvenir dans son cadre. Quand le souvenir pâlit, un voile monte depuis le bas ;
 * il ne retire rien : le texte alternatif reste, et un bouton montre l'image nette.
 * Pas de voile sans ce bouton.
 */
export function ImageVoilee({ image, nettete }: Props) {
  const [nette, setNette] = useState(false);
  const brut = nettete === null ? 0 : Math.min(1, Math.max(0, 1 - nettete));
  const voilee = brut >= VOILE_MINIMUM;
  const voile = voilee && !nette ? brut : 0;
  const imaginee = image.nature === 'imaginee';
  const style = { '--voile': voile.toFixed(3) } as CSSProperties;

  return (
    <div
      className={`cadre cadre--${image.nature}`}
      style={style}
      data-nette={(voilee && nette) || undefined}
    >
      <figure className="cadre__figure">
        <div className="cadre__vitre">
          <img
            className="cadre__image"
            src={image.chemin}
            alt={image.alt}
            width={image.largeur}
            height={image.hauteur}
            decoding="async"
          />
          <span className="cadre__voile" aria-hidden="true" />
          <span className="cadre__etiquette" aria-hidden="true">
            {imaginee ? 'Image imaginée' : 'Archive'}
          </span>
        </div>
        <figcaption className="cadre__legende">
          {imaginee ? (
            <>
              <strong className="cadre__nature">Image imaginée.</strong> Ce souvenir n'a pas encore
              eu lieu : l'illustration a été générée pour le musée ({image.credit.licence}).
            </>
          ) : (
            <>
              <strong className="cadre__nature">Image d'archive.</strong> {image.credit.auteur},{' '}
              {image.credit.licence}
              {image.credit.lien && (
                <>
                  ,{' '}
                  <a href={image.credit.lien} rel="noopener noreferrer">
                    source sur {nomDeSource(image.credit.lien)}
                  </a>
                </>
              )}
              .
            </>
          )}
        </figcaption>
      </figure>
      {voilee && (
        <button
          type="button"
          className="cadre__nette"
          aria-pressed={nette}
          onClick={() => setNette((n) => !n)}
        >
          Voir l'image nette
        </button>
      )}
    </div>
  );
}
