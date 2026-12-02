import { Component, type ReactNode } from 'react';

interface Props {
  /** Ce qui est protégé, pour le message d'erreur. */
  nom: string;
  /** Si vrai, rien n'est affiché en cas d'erreur (utile pour un widget). */
  discret?: boolean;
  children: ReactNode;
}

/** Empêche l'erreur d'un défi de faire tomber tout le site. */
export class Garde extends Component<Props, { erreur: boolean }> {
  override state = { erreur: false };

  static getDerivedStateFromError() {
    return { erreur: true };
  }

  override componentDidCatch(erreur: unknown) {
    console.error(`[${this.props.nom}]`, erreur);
  }

  override render() {
    if (!this.state.erreur) return this.props.children;
    if (this.props.discret) return null;
    return <p role="alert">Cette partie du site est momentanément indisponible.</p>;
  }
}
