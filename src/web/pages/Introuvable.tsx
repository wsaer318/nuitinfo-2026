import { Link } from 'react-router';
import { useTitre } from '../titre.ts';

export function Introuvable({ quoi = 'Cette page' }: { quoi?: string }) {
  useTitre('Introuvable');
  return (
    <section className="introuvable apparition">
      <h1>Introuvable</h1>
      <p className="introuvable__texte">
        {quoi} n'est pas dans le musée. Vérifiez l'adresse, ou repartez du seuil : tout ce que le
        musée garde y commence.
      </p>
      <p>
        <Link to="/">Revenir au seuil</Link>
      </p>
    </section>
  );
}
