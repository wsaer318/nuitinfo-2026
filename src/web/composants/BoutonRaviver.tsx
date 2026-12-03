import { useState } from 'react';
import type { Souvenir } from '../../core/index.ts';
import { useMemoire } from '../memoire.tsx';

const MESSAGES = {
  accepte: 'Ce souvenir est de nouveau net pour tous.',
  repete: 'Ce souvenir est déjà net : vous venez de le raviver.',
  echec: "Le musée ne répond pas pour l'instant. Réessayez dans une minute.",
} as const;

interface Props {
  souvenir: Souvenir;
  libelle?: string;
}

/** Un bouton ordinaire : clavier, souris, toucher et lecteur d'écran font la même chose. */
export function BoutonRaviver({ souvenir, libelle = 'Raviver ce souvenir' }: Props) {
  const { raviver } = useMemoire();
  const [enCours, setEnCours] = useState(false);
  const [message, setMessage] = useState<{ texte: string; succes: boolean } | null>(null);

  async function agir() {
    if (enCours) return;
    setEnCours(true);
    // Vider d'abord : un même message répété est ainsi annoncé de nouveau.
    setMessage(null);
    const reponse = await raviver(souvenir.id);
    setEnCours(false);
    if (reponse?.resultat === 'accepte') setMessage({ texte: MESSAGES.accepte, succes: true });
    else if (reponse?.resultat === 'repete') setMessage({ texte: MESSAGES.repete, succes: true });
    else setMessage({ texte: MESSAGES.echec, succes: false });
  }

  return (
    <div className="raviver">
      <button
        type="button"
        className="bouton-raviver"
        aria-disabled={enCours || undefined}
        data-en-cours={enCours || undefined}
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
