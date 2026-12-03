/**
 * Un souvenir qu'on vient de raviver envoie une onde de lumière aux autres :
 * chaque trait de la page frémit quand elle l'atteint, plus tard s'il est loin.
 */

const EVENEMENT = 'remanence:onde';

export interface Onde {
  id: string;
  /** Point de départ, en pixels de la fenêtre. */
  x: number;
  y: number;
}

export function lancerOnde(id: string, depuis?: Element | null): void {
  const rect = depuis?.getBoundingClientRect();
  const detail: Onde = {
    id,
    x: rect ? rect.left + rect.width / 2 : window.innerWidth / 2,
    y: rect ? rect.top + rect.height / 2 : window.innerHeight / 2,
  };
  window.dispatchEvent(new CustomEvent<Onde>(EVENEMENT, { detail }));
}

export function ecouterOndes(rappel: (onde: Onde) => void): () => void {
  const ecouteur = (e: Event) => {
    const detail = (e as CustomEvent<Onde>).detail;
    if (detail && typeof detail.id === 'string') rappel(detail);
  };
  window.addEventListener(EVENEMENT, ecouteur);
  return () => window.removeEventListener(EVENEMENT, ecouteur);
}
