import { type CSSProperties, useState } from 'react';
import type { ImageSouvenir } from '../../core/index.ts';

interface Props {
  image: ImageSouvenir;
  /** Part encore nette du souvenir, de 0 à 1. `null` si la mémoire est inconnue : pas de voile. */
  nettete: number | null;
}

/**
 * L'image d'un souvenir dans son cadre. Quand le souvenir pâlit, un voile monte depuis le bas ;
 * il ne retire rien : le texte alternatif reste, et un bouton montre l'image nette.
 */
export function ImageVoilee({ image, nettete }: Props) {
  const [nette, setNette] = useState(false);
  const voile = nettete === null ? 0 : Math.min(1, Math.max(0, 1 - nettete));
  const voilee = voile > 0.02;
  const imaginee = image.nature === 'imaginee';
  const style = { '--voile': nette ? 0 : voile.toFixed(3) } as CSSProperties;

  return (
    <figure
      className={`cadre cadre--${image.nature}`}
      style={style}
      data-nette={nette || undefined}
    >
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
            <strong className="cadre__nature">Image imaginée.</strong> Ce souvenir n'a pas encore eu
            lieu : l'illustration a été générée pour le musée ({image.credit.licence}).
          </>
        ) : (
          <>
            <strong className="cadre__nature">Image d'archive.</strong> {image.credit.auteur},{' '}
            {image.credit.licence}
            {image.credit.lien && (
              <>
                ,{' '}
                <a href={image.credit.lien} rel="noopener noreferrer">
                  source sur Wikimedia Commons
                </a>
              </>
            )}
            .
          </>
        )}
      </figcaption>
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
    </figure>
  );
}
