import { useEffect, useState } from 'react';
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
import { LienVue, useRevele } from '../transitions.tsx';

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
        <LienVue to={`/salles/${salle.id}`} className="lien-etendu">
          {salle.nom}
        </LienVue>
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
        <Trait
          souvenir={souvenir}
          part={s?.nettete ?? null}
          taille="grand"
          nomTransition={`trait-${souvenir.id}`}
        />
        <div className="designe__texte apparition">
          <p className="designe__titre">
            <LienVue to={`/souvenirs/${souvenir.id}`}>{souvenir.titre}</LienVue>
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

/** Le souvenir le plus fragile, puis les six salles : le musée en pages. */
export function ContenuSalles({ titre }: { titre: boolean }) {
  const { memoire, indisponible, maintenant, situation } = useMemoire();
  // Le souvenir désigné est choisi une fois : il ne doit pas changer sous le
  // doigt du visiteur juste après qu'il l'a ravivé.
  const [designe, setDesigne] = useState<Souvenir | null>(null);
  useRevele('.salle-carte, .designe', designe?.id);
  useEffect(() => {
    if (designe || !memoire) return;
    const [premier] = plusMenaces(SOUVENIRS, memoire, maintenant(), 1);
    if (premier) setDesigne(premier);
  }, [designe, memoire, maintenant]);

  return (
    <>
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
        {titre ? (
          <h2 id="salles-titre" className="surtitre">
            Les six salles
          </h2>
        ) : (
          <h2 id="salles-titre" className="visuellement-cache">
            Les six salles
          </h2>
        )}
        <ul className="salles__liste">
          {SALLES.map((salle) => (
            <CarteSalle key={salle.id} salle={salle} situation={situation} />
          ))}
        </ul>
      </section>
    </>
  );
}

export function PageSalles() {
  useTitre('Les salles');
  return (
    <article className="page-salles">
      <nav className="fil" aria-label="Fil d'Ariane">
        <span aria-current="page">Les salles</span>
        <LienVue to="/" className="fil__scene">
          Voir dans la scène
        </LienVue>
      </nav>
      <header className="salle__entete apparition">
        <h1>Les salles du musée</h1>
        <p className="salle__presentation">
          Six salles, des souvenirs rangés de 2006 à 2046. Celui qui s'efface le plus vite vient en
          tête : un geste suffit à le raviver pour tout le monde.
        </p>
      </header>
      <ContenuSalles titre />
    </article>
  );
}
