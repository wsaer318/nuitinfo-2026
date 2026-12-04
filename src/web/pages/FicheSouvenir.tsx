import type { CSSProperties } from 'react';
import { useParams } from 'react-router';
import { natureDe, SALLES, SOUVENIRS, type Source } from '../../core/index.ts';
import { BoutonRaviver } from '../composants/BoutonRaviver.tsx';
import { Etat } from '../composants/Etat.tsx';
import { Frise } from '../composants/Frise.tsx';
import { ImageVoilee } from '../composants/ImageVoilee.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienNoir, LienVue } from '../transitions.tsx';
import { Introuvable } from './Introuvable.tsx';

const FORMAT_HEURE = new Intl.DateTimeFormat('fr-FR', {
  dateStyle: 'long',
  timeStyle: 'short',
});

function LienSource({ source }: { source: Source }) {
  return (
    <>
      <a href={source.lien} rel="noopener noreferrer">
        {source.reference}
      </a>
      <span className="provenance__consulte"> (relu le {source.consulteLe})</span>
    </>
  );
}

function nombreDeRavivages(n: number): string {
  if (n === 0) return "Jamais ravivé depuis l'ouverture du musée.";
  if (n === 1) return "Ravivé une fois depuis l'ouverture du musée.";
  return `Ravivé ${n} fois depuis l'ouverture du musée.`;
}

export function FicheSouvenir() {
  const { id } = useParams();
  const souvenir = SOUVENIRS.find((s) => s.id === id);
  useTitre(souvenir?.titre ?? 'Introuvable');
  // Lire la fiche ne ravive rien : seule la mémoire est consultée.
  const { situation } = useMemoire();
  if (!souvenir) return <Introuvable quoi="Ce souvenir" />;

  const salle = SALLES.find((s) => s.id === souvenir.salle);
  const nature = natureDe(souvenir);
  const s = situation(souvenir);
  const nettete = s?.nettete ?? null;
  const pourcent = nettete === null ? null : Math.round(nettete * 100);

  return (
    <article
      className={`fiche fiche--${nature} fiche--${s?.etat ?? 'inconnu'}`}
      style={{ '--nettete': nettete ?? 1 } as CSSProperties}
    >
      <nav className="fil" aria-label="Fil d'Ariane">
        <ol className="fil__chemin">
          <li>
            <LienVue to="/salles">Les salles</LienVue>
          </li>
          {salle && (
            <li>
              <LienVue to={`/salles/${salle.id}`}>{salle.nom}</LienVue>
            </li>
          )}
          <li aria-current="page">{souvenir.titre}</li>
        </ol>
        {/* Vers la Scène, devant ce souvenir : par le noir, avec l'image rémanente du trait. */}
        <LienNoir
          to={`/?souvenir=${souvenir.id}`}
          souvenir={souvenir}
          partTrait={nettete}
          className="fil__scene"
        >
          Voir dans la scène
        </LienNoir>
      </nav>

      <header className="fiche__entete">
        <p className="fiche__mention">
          <span className="fiche__nature">{nature === 'archive' ? 'Archive' : 'Rapporté'}</span>
          {salle && <span> · Salle {salle.nom}</span>}
        </p>
        <h1 className="fiche__titre">{souvenir.titre}</h1>
        <Frise souvenir={souvenir} />
      </header>

      <div className={`fiche__vitrine${souvenir.image ? '' : ' fiche__vitrine--seule'}`}>
        {souvenir.image && (
          <ImageVoilee key={souvenir.id} image={souvenir.image} nettete={nettete} />
        )}
        <figure className="fiche__trait">
          <Trait
            souvenir={souvenir}
            part={nettete}
            taille="grand"
            nomTransition={`trait-${souvenir.id}`}
          />
          <figcaption>{souvenir.evoque}</figcaption>
        </figure>
      </div>

      <div className="fiche__corps">
        <div className="fiche__texte apparition">
          <p className="cartel">{souvenir.cartel}</p>

          <dl className="releve releve--fiche">
            <div>
              <dt>Année</dt>
              <dd>{souvenir.annee}</dd>
            </div>
            <div>
              <dt>Lieu</dt>
              <dd>{souvenir.lieu}</dd>
            </div>
            <div>
              <dt>Qui</dt>
              <dd>{souvenir.qui}</dd>
            </div>
          </dl>

          {nature === 'archive' ? (
            <section className="provenance provenance--archive" aria-labelledby="provenance">
              <h2 id="provenance" className="surtitre">
                Archive
              </h2>
              {souvenir.source ? (
                <p>
                  <LienSource source={souvenir.source} />
                </p>
              ) : (
                <p>Source en cours de relecture.</p>
              )}
            </section>
          ) : (
            <section className="provenance provenance--rapporte" aria-labelledby="provenance">
              <h2 id="provenance" className="surtitre">
                Rapporté
              </h2>
              <p>Ce souvenir vient du futur, il n'a pas encore eu lieu.</p>
              {souvenir.ancre && (
                <p>
                  Ce qui est déjà décidé : <LienSource source={souvenir.ancre} />
                </p>
              )}
            </section>
          )}
        </div>

        <section className="memoire-souvenir" aria-labelledby="memoire-titre">
          <h2 id="memoire-titre" className="surtitre">
            Dans la mémoire commune
          </h2>
          <p className="memoire-souvenir__etat">
            <Etat etat={s?.etat ?? null} />
          </p>
          {pourcent !== null && (
            <div className="nettete">
              <p className="nettete__texte">{pourcent} % du trait encore net</p>
              <span className="nettete__jauge" aria-hidden="true">
                <span className="nettete__part" />
              </span>
            </div>
          )}
          {s && (
            <p className="memoire-souvenir__compte">
              {nombreDeRavivages(s.ravivages)}
              {s.dernierRavivage !== null && (
                <> Dernière fois le {FORMAT_HEURE.format(s.dernierRavivage)}.</>
              )}
            </p>
          )}
          <BoutonRaviver souvenir={souvenir} />
          <p className="memoire-souvenir__registre">
            <LienVue to={`/registre?souvenir=${souvenir.id}`}>Voir les visites comptées</LienVue>
          </p>
        </section>
      </div>
    </article>
  );
}
