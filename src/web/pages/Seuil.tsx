import { useEffect, useState } from 'react';
import { Link } from 'react-router';
import {
  type EtatSouvenir,
  plusMenaces,
  SALLES,
  type Salle,
  type Situation,
  SOUVENIRS,
  type Souvenir,
} from '../../core/index.ts';
import { BoutonRaviver } from '../composants/BoutonRaviver.tsx';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';

const ETATS: readonly { etat: EtatSouvenir; un: string; plusieurs: string }[] = [
  { etat: 'net', un: 'net', plusieurs: 'nets' },
  { etat: 'voile', un: 'voilé', plusieurs: 'voilés' },
  { etat: 'presque-efface', un: 'presque effacé', plusieurs: 'presque effacés' },
];

function Repartition({
  souvenirs,
  situation,
}: {
  souvenirs: readonly Souvenir[];
  situation: (s: Souvenir) => Situation | null;
}) {
  const situations = souvenirs.map(situation);
  if (situations.some((s) => s === null)) {
    return <p className="salle-carte__etats salle-carte__etats--inconnu">État indisponible</p>;
  }
  return (
    <ul className="salle-carte__etats">
      {ETATS.map(({ etat, un, plusieurs }) => {
        const n = situations.filter((s) => s?.etat === etat).length;
        return (
          <li key={etat} className={`salle-carte__compte salle-carte__compte--${etat}`}>
            <span className="salle-carte__nombre">{n}</span> {n > 1 ? plusieurs : un}
          </li>
        );
      })}
    </ul>
  );
}

function CarteSalle({
  salle,
  situation,
}: {
  salle: Salle;
  situation: (s: Souvenir) => Situation | null;
}) {
  const souvenirs = SOUVENIRS.filter((s) => s.salle === salle.id);
  return (
    <li className="salle-carte">
      {souvenirs.length > 0 && (
        <div className="salle-carte__traits">
          {souvenirs.map((s) => (
            <Trait
              key={s.id}
              souvenir={s}
              part={situation(s)?.nettete ?? null}
              taille="petit"
              decoratif
            />
          ))}
        </div>
      )}
      <h3 className="salle-carte__nom">
        <Link to={`/salles/${salle.id}`} className="lien-etendu">
          {salle.nom}
        </Link>
      </h3>
      <p className="salle-carte__presentation">{salle.presentation}</p>
      {souvenirs.length > 0 ? (
        <Repartition souvenirs={souvenirs} situation={situation} />
      ) : (
        <p className="salle-carte__vide">Cette salle attend encore ses souvenirs.</p>
      )}
    </li>
  );
}

function SouvenirDesigne({ souvenir }: { souvenir: Souvenir }) {
  const { situation } = useMemoire();
  const s = situation(souvenir);
  return (
    <section className="designe" aria-labelledby="designe-titre">
      <h2 id="designe-titre" className="surtitre">
        Le souvenir le plus fragile
      </h2>
      <div className="designe__corps">
        <Trait souvenir={souvenir} part={s?.nettete ?? null} taille="grand" />
        <div className="designe__texte">
          <p className="designe__titre">
            <Link to={`/souvenirs/${souvenir.id}`}>{souvenir.titre}</Link>
          </p>
          <p className="releve">
            <span>{souvenir.annee}</span>
            <Mention souvenir={souvenir} />
            <Etat etat={s?.etat ?? null} />
          </p>
          <BoutonRaviver souvenir={souvenir} libelle="Raviver ce souvenir pour tout le monde" />
        </div>
      </div>
    </section>
  );
}

export function Seuil() {
  useTitre(null);
  const { memoire, indisponible, maintenant, situation } = useMemoire();

  // Le souvenir désigné est choisi une fois : il ne doit pas changer sous le
  // doigt du visiteur juste après qu'il l'a ravivé.
  const [designe, setDesigne] = useState<Souvenir | null>(null);
  useEffect(() => {
    if (designe || !memoire) return;
    const [premier] = plusMenaces(SOUVENIRS, memoire, maintenant(), 1);
    if (premier) setDesigne(premier);
  }, [designe, memoire, maintenant]);

  return (
    <>
      <header className="seuil">
        <h1 className="seuil__nom">Rémanence</h1>
        <p className="seuil__sous-titre">Le musée des réussites de l'Humanité, 2006–2046</p>
        <p className="seuil__accueil">
          Vous revenez de 2046. Vos souvenirs s'effacent. Aidez-nous à les garder.
        </p>
      </header>

      {designe ? (
        <SouvenirDesigne souvenir={designe} />
      ) : (
        !memoire && (
          <p className="seuil__attente" role="status">
            {indisponible
              ? "La mémoire commune ne répond pas pour l'instant. Les salles restent ouvertes."
              : 'Le musée rassemble sa mémoire…'}
          </p>
        )
      )}

      <section className="salles" aria-labelledby="salles-titre">
        <h2 id="salles-titre" className="surtitre">
          Les six salles
        </h2>
        <ul className="salles__liste">
          {SALLES.map((salle) => (
            <CarteSalle key={salle.id} salle={salle} situation={situation} />
          ))}
        </ul>
      </section>
    </>
  );
}
