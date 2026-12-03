import { useEffect, useRef, useState } from 'react';
import type { Provenance, ReponseRavivage, Souvenir } from '../../core/index.ts';
import { useMemoire } from '../memoire.tsx';
import { lancerOnde } from './onde.ts';

export const MESSAGES = {
  accepte: 'Ce souvenir est de nouveau net pour tous.',
  repete: 'Ce souvenir est déjà net : vous venez de le raviver.',
  echec: "Le musée ne répond pas pour l'instant. Réessayez dans une minute.",
} as const;

/** Le message à afficher après un ravivage, et s'il annonce une réussite. */
export function messageRavivage(reponse: ReponseRavivage | null): {
  texte: string;
  succes: boolean;
} {
  if (reponse?.resultat === 'accepte') return { texte: MESSAGES.accepte, succes: true };
  if (reponse?.resultat === 'repete') return { texte: MESSAGES.repete, succes: true };
  return { texte: MESSAGES.echec, succes: false };
}

interface Props {
  souvenir: Souvenir;
  libelle?: string;
  /** D'où vient le geste, pour la mémoire commune. */
  provenance?: Provenance;
  /** Appelé après une réponse du musée. */
  onRavive?: (reponse: ReponseRavivage | null) => void;
}

/** Un bouton ordinaire : clavier, souris, toucher et lecteur d'écran font la même chose. */
export function BoutonRaviver({
  souvenir,
  libelle = 'Raviver ce souvenir',
  provenance = 'pages',
  onRavive,
}: Props) {
  const { raviver } = useMemoire();
  const [enCours, setEnCours] = useState(false);
  const [onde, setOnde] = useState(false);
  const [message, setMessage] = useState<{ texte: string; succes: boolean } | null>(null);
  const bouton = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!onde) return;
    const minuterie = window.setTimeout(() => setOnde(false), 1000);
    return () => window.clearTimeout(minuterie);
  }, [onde]);

  async function agir() {
    if (enCours) return;
    setEnCours(true);
    // Vider d'abord : un même message répété est ainsi annoncé de nouveau.
    setMessage(null);
    const reponse = await raviver(souvenir.id, provenance);
    setEnCours(false);
    setMessage(messageRavivage(reponse));
    if (reponse?.resultat === 'accepte') {
      setOnde(true);
      lancerOnde(souvenir.id, bouton.current);
    }
    onRavive?.(reponse);
  }

  return (
    <div className="raviver">
      <button
        ref={bouton}
        type="button"
        className="bouton-raviver"
        aria-disabled={enCours || undefined}
        data-en-cours={enCours || undefined}
        data-onde={onde || undefined}
        onClick={agir}
      >
        <span className="bouton-raviver__lueur" aria-hidden="true" />
        {libelle}
      </button>
      <p
        className={`raviver__message${message && !message.succes ? ' raviver__message--echec' : ''}`}
        aria-live="polite"
      >
        {message?.texte}
      </p>
    </div>
  );
}
