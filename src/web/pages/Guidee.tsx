import { useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { natureDe, SALLES, SOUVENIRS } from '../../core/index.ts';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienNoir, LienVue } from '../transitions.tsx';
import { etapesGuidee } from '../visite3d/guide.ts';

/**
 * La visite guidée, sans 3D : le même trajet que dans la Scène (`guide.ts`), salle
 * après salle et de 2006 à 2046 dans chacune, un souvenir à la fois. L'étape est
 * dans l'adresse (`/guidee?etape=7`) : on recharge, on partage, on revient en arrière.
 */

const ETAPES = etapesGuidee(SOUVENIRS, SALLES);

function adresse(rang: number): string {
  return `/guidee?etape=${rang}`;
}

/** Le rang demandé, de 1 à 38 ; une étape absente ou illisible ramène au début. */
function lireRang(brut: string | null): number {
  const n = Number.parseInt(brut ?? '', 10);
  if (!Number.isFinite(n)) return 1;
  return Math.min(ETAPES.length, Math.max(1, n));
}

export function PageGuidee() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const { situation } = useMemoire();
  const total = ETAPES.length;
  const rang = lireRang(params.get('etape'));
  const etape = ETAPES[rang - 1];
  const souvenir = etape ? SOUVENIRS.find((s) => s.id === etape.id) : undefined;
  const salle = SALLES.find((s) => s.id === souvenir?.salle);
  const premier = rang === 1;
  const dernier = rang === total;
  useTitre(souvenir ? `Visite guidée, ${rang} sur ${total} : ${souvenir.titre}` : 'Visite guidée');

  // Une adresse hors des bornes est corrigée sur place, sans ajouter d'entrée à l'historique.
  const demande = params.get('etape');
  useEffect(() => {
    if (demande !== String(rang)) navigate(adresse(rang), { replace: true });
  }, [demande, rang, navigate]);

  // ← et → changent d'étape, hors des champs de saisie.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
      const cible = e.target instanceof Element ? e.target : null;
      if (cible?.closest('input, select, textarea, [contenteditable="true"]')) return;
      const voulu = rang + (e.key === 'ArrowRight' ? 1 : -1);
      if (voulu < 1 || voulu > ETAPES.length) return;
      e.preventDefault();
      navigate(adresse(voulu));
    };
    window.addEventListener('keydown', surTouche);
    return () => window.removeEventListener('keydown', surTouche);
  }, [rang, navigate]);

  if (!souvenir || !etape) {
    return (
      <article className="guidee">
        <h1>Visite guidée</h1>
        <p>Le musée attend encore ses souvenirs.</p>
      </article>
    );
  }

  const nature = natureDe(souvenir);
  const s = situation(souvenir);
  // On entre dans une salle : on le dit, comme le hall de la Scène.
  const nouvelleSalle = premier || ETAPES[rang - 2]?.salle !== etape.salle;

  return (
    <article className={`guidee fiche--${nature}`}>
      <nav className="fil" aria-label="Fil d'Ariane">
        <ol className="fil__chemin">
          <li>
            <LienVue to="/salles">Les salles</LienVue>
          </li>
          <li aria-current="page">Visite guidée</li>
        </ol>
        <LienNoir
          to={`/?souvenir=${souvenir.id}`}
          souvenir={souvenir}
          partTrait={s?.nettete ?? null}
          className="fil__scene"
        >
          Voir dans la scène
        </LienNoir>
      </nav>

      <header className="guidee__entete">
        <p className="surtitre guidee__salle">
          {nouvelleSalle ? 'On entre dans la salle ' : 'Salle '}
          {salle ? <LienVue to={`/salles/${salle.id}`}>{salle.nom}</LienVue> : null}
        </p>
        <nav className="guidee__pas" aria-label="Étapes de la visite">
          {premier ? (
            <span className="guidee__lien guidee__lien--inactif" aria-hidden="true">
              ‹ Précédent
            </span>
          ) : (
            <LienVue to={adresse(rang - 1)} className="guidee__lien" rel="prev">
              <span aria-hidden="true">‹</span> Précédent
            </LienVue>
          )}
          <p className="guidee__place">
            <span>
              <span className="guidee__rang">{rang}</span> sur {total}
            </span>
            <span className="guidee__jauge" aria-hidden="true">
              <span style={{ width: `${(rang / total) * 100}%` }} />
            </span>
          </p>
          {dernier ? (
            <LienVue to="/sortie" className="guidee__lien guidee__lien--fort">
              Sortir du musée <span aria-hidden="true">›</span>
            </LienVue>
          ) : (
            <LienVue to={adresse(rang + 1)} className="guidee__lien guidee__lien--fort" rel="next">
              Suivant <span aria-hidden="true">›</span>
            </LienVue>
          )}
        </nav>
      </header>

      <p className="visuellement-cache" aria-live="polite">
        Étape {rang} sur {total} : {souvenir.titre}, {souvenir.annee}.
      </p>

      <figure className="fiche__trait guidee__trait">
        <Trait souvenir={souvenir} part={s?.nettete ?? null} taille="grand" />
        <figcaption>{souvenir.evoque}</figcaption>
      </figure>

      <div className="fiche__texte">
        <h1 className="fiche__titre">{souvenir.titre}</h1>
        <p className="releve">
          <span>{souvenir.annee}</span>
          <Mention souvenir={souvenir} />
          <Etat etat={s?.etat ?? null} />
        </p>
        <p className="cartel">{souvenir.cartel}</p>
        <p className="guidee__fiche">
          <LienVue to={`/souvenirs/${souvenir.id}`}>Lire la fiche complète</LienVue>
        </p>
        {dernier && (
          <section className="guidee__fin" aria-labelledby="guidee-fin">
            <h2 id="guidee-fin" className="surtitre">
              Fin de la visite
            </h2>
            <p>
              Vous avez traversé les salles du musée, de 2006 à 2046. Avant de partir, passez par la
              sortie : vous y retrouverez ce que vous avez ravivé.
            </p>
            <p className="guidee__actions">
              <LienVue to="/sortie" className="guidee__lien guidee__lien--fort">
                Sortir du musée
              </LienVue>
              <LienVue to={adresse(1)} className="guidee__lien">
                Recommencer la visite
              </LienVue>
            </p>
          </section>
        )}
      </div>
    </article>
  );
}
