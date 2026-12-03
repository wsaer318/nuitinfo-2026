import { Link, useParams } from 'react-router';
import { natureDe, SALLES, SOUVENIRS, type Souvenir } from '../../core/index.ts';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { Introuvable } from './Introuvable.tsx';

function Piece({ souvenir }: { souvenir: Souvenir }) {
  const { situation } = useMemoire();
  const s = situation(souvenir);
  return (
    <li className={`piece piece--${s?.etat ?? 'inconnu'}`}>
      <Trait souvenir={souvenir} part={s?.nettete ?? null} />
      <div className="piece__texte">
        <p className="piece__annee">{souvenir.annee}</p>
        <h3 className="piece__titre">
          <Link to={`/souvenirs/${souvenir.id}`} className="lien-etendu">
            {souvenir.titre}
          </Link>
        </h3>
        <p className="releve">
          <Mention souvenir={souvenir} />
          <Etat etat={s?.etat ?? null} />
        </p>
      </div>
    </li>
  );
}

function Epoque({
  id,
  titre,
  souvenirs,
}: {
  id: string;
  titre: string;
  souvenirs: readonly Souvenir[];
}) {
  if (souvenirs.length === 0) return null;
  return (
    <section className={`epoque epoque--${id}`} aria-labelledby={`epoque-${id}`}>
      <h2 id={`epoque-${id}`} className="surtitre">
        {titre}
      </h2>
      <ol className="pieces">
        {souvenirs.map((s) => (
          <Piece key={s.id} souvenir={s} />
        ))}
      </ol>
    </section>
  );
}

export function PageSalle() {
  const { id } = useParams();
  const salle = SALLES.find((s) => s.id === id);
  useTitre(salle?.nom ?? 'Introuvable');
  if (!salle) return <Introuvable quoi="Cette salle" />;

  const souvenirs = SOUVENIRS.filter((s) => s.salle === salle.id).sort((a, b) => a.annee - b.annee);
  const hier = souvenirs.filter((s) => natureDe(s) === 'archive');
  const demain = souvenirs.filter((s) => natureDe(s) === 'rapporte');

  return (
    <article className="salle">
      <nav className="fil" aria-label="Fil d'Ariane">
        <Link to="/">Le seuil</Link>
      </nav>
      <header className="salle__entete">
        <h1>{salle.nom}</h1>
        <p className="salle__presentation">{salle.presentation}</p>
      </header>
      {souvenirs.length === 0 ? (
        <p className="salle__vide">
          Cette salle attend encore ses souvenirs. Les autres salles sont ouvertes depuis le seuil.
        </p>
      ) : (
        <>
          <Epoque id="hier" titre="Hier, ce qui est arrivé" souvenirs={hier} />
          <Epoque id="demain" titre="Demain, ce qui reste à faire" souvenirs={demain} />
        </>
      )}
    </article>
  );
}
