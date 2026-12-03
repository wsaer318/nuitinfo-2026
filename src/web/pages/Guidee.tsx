import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router';
import { natureDe, SALLES, SOUVENIRS } from '../../core/index.ts';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienNoir, LienVue } from '../transitions.tsx';
import { dureeLecture, etapesGuidee } from '../visite3d/guide.ts';
import { useRendu } from '../visite3d/useNiveau.ts';

/**
 * La visite guidée, sans 3D : le même trajet que dans la Scène (`guide.ts`), de 2006
 * à 2046 dans l'ordre du temps, toutes salles confondues, un souvenir à la fois. L'étape
 * est dans l'adresse (`/guidee?etape=7`) : on recharge, on partage, on revient en arrière.
 *
 * L'avance automatique laisse à chaque cartel le même temps de lecture que dans la Scène.
 * Elle ne part que si on la demande, et n'existe pas en mouvement réduit : là, on avance
 * soi-même.
 */

type Lecture = 'arretee' | 'en_cours' | 'en_pause';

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
  const { reduit } = useRendu();

  // ---------- L'avance automatique ----------

  const [lecture, setLecture] = useState<Lecture>('arretee');
  /** Le temps déjà lu sur l'étape `rangLu` : une pause le garde, une autre étape l'efface. */
  const lu = useRef({ rangLu: 0, ecoule: 0, depuis: 0 });
  const dureeEtape = etape ? dureeLecture(etape) : 0;

  useEffect(() => {
    if (lecture !== 'en_cours' || reduit || dureeEtape === 0) return;
    if (lu.current.rangLu !== rang) lu.current = { rangLu: rang, ecoule: 0, depuis: 0 };
    lu.current.depuis = performance.now();
    const minuterie = window.setTimeout(
      () => {
        lu.current = { rangLu: 0, ecoule: 0, depuis: 0 };
        // Une étape à la fois : une minuterie en retard ne saute aucun cartel.
        if (rang < ETAPES.length) navigate(adresse(rang + 1));
        else setLecture('arretee');
      },
      Math.max(0, dureeEtape - lu.current.ecoule),
    );
    return () => window.clearTimeout(minuterie);
  }, [lecture, reduit, rang, dureeEtape, navigate]);

  /** La pause garde le souvenir en cours et le temps déjà lu. */
  const pauser = useCallback(() => {
    const l = lu.current;
    if (l.rangLu === rang && l.depuis > 0) {
      l.ecoule = Math.min(dureeEtape - 1, l.ecoule + performance.now() - l.depuis);
      l.depuis = 0;
    }
    setLecture((x) => (x === 'en_cours' ? 'en_pause' : x));
  }, [rang, dureeEtape]);

  // Onglet caché : la lecture attend sur le souvenir en cours, et repart au retour.
  const pauseAuto = useRef(false);
  const lectureCourante = useRef(lecture);
  lectureCourante.current = lecture;
  useEffect(() => {
    const surVisibilite = () => {
      if (document.visibilityState === 'hidden') {
        if (lectureCourante.current !== 'en_cours') return;
        pauseAuto.current = true;
        pauser();
      } else if (pauseAuto.current) {
        pauseAuto.current = false;
        setLecture((x) => (x === 'en_pause' ? 'en_cours' : x));
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    return () => document.removeEventListener('visibilitychange', surVisibilite);
  }, [pauser]);

  const basculerLecture = () => {
    pauseAuto.current = false;
    if (lecture === 'en_cours') {
      pauser();
      return;
    }
    if (lecture === 'arretee' && rang === total) {
      lu.current = { rangLu: 0, ecoule: 0, depuis: 0 };
      navigate(adresse(1));
    }
    setLecture('en_cours');
  };

  // ---------- Le focus ----------

  // Le lien qui avait le focus peut disparaître (« Précédent » à la première étape) : le
  // focus passe à la première commande encore là, au lieu de retomber sur la page.
  const pas = useRef<HTMLElement>(null);
  const focusDansPas = useRef(false);
  useEffect(() => {
    const nav = pas.current;
    if (!nav || !focusDansPas.current || rang < 1) return;
    if (nav.contains(document.activeElement)) return;
    nav.querySelector<HTMLElement>('a[href], button')?.focus();
  }, [rang]);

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
      // Le visiteur choisit son pas : la lecture en cours repart du début de l'étape.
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
        <nav
          ref={pas}
          className="guidee__pas"
          aria-label="Étapes de la visite"
          onFocus={() => {
            focusDansPas.current = true;
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              focusDansPas.current = false;
            }
          }}
        >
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
            <LienVue to="/salles" className="guidee__lien guidee__lien--fort">
              Retour aux salles <span aria-hidden="true">›</span>
            </LienVue>
          ) : (
            <LienVue to={adresse(rang + 1)} className="guidee__lien guidee__lien--fort" rel="next">
              Suivant <span aria-hidden="true">›</span>
            </LienVue>
          )}
        </nav>
        {!reduit && (
          <p className="guidee__auto">
            <button type="button" className="guidee__lien guidee__bouton" onClick={basculerLecture}>
              {lecture === 'en_cours' ? (
                <>
                  <span aria-hidden="true">❚❚</span> Pause
                </>
              ) : lecture === 'en_pause' ? (
                <>
                  <span aria-hidden="true">▶</span> Reprendre
                </>
              ) : dernier ? (
                <>
                  <span aria-hidden="true">↺</span> Recommencer en avance automatique
                </>
              ) : (
                <>
                  <span aria-hidden="true">▶</span> Avance automatique
                </>
              )}
            </button>
            {lecture !== 'arretee' && (
              <span className="guidee__etat">
                {lecture === 'en_cours'
                  ? 'Le souvenir suivant viendra de lui-même.'
                  : 'En pause sur ce souvenir.'}
              </span>
            )}
          </p>
        )}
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
            <p>Vous avez traversé le musée de 2006 à 2046, dans l'ordre du temps.</p>
            <p className="guidee__actions">
              <LienVue to="/salles" className="guidee__lien guidee__lien--fort">
                Retour aux salles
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
