import { type FormEvent, useCallback, useEffect, useRef, useState } from 'react';
import { SOUVENIRS, type Souvenir } from '../../core/index.ts';
import { Trait } from '../composants/Trait.tsx';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';

const CLE_PROMESSE = 'remanence.promesse';

function compte(n: number): string {
  return n > 1 ? `${n} souvenirs` : `${n} souvenir`;
}

/** `sessionStorage` peut être refusé (navigation privée, réglages) : on s'en passe alors. */
function dejaPromis(): boolean {
  try {
    return sessionStorage.getItem(CLE_PROMESSE) !== null;
  } catch {
    return false;
  }
}

function noterPromesse(): void {
  try {
    sessionStorage.setItem(CLE_PROMESSE, '1');
  } catch {
    // Rien à faire : la promesse est comptée, seul le rappel est perdu.
  }
}

/** Le choix du souvenir dont le visiteur promet de se souvenir. Une promesse par visite. */
function Promesse({ retenus, onPromis }: { retenus: Souvenir[]; onPromis: () => void }) {
  const [promis, setPromis] = useState(dejaPromis);
  const [choix, setChoix] = useState<string | null>(null);
  const [envoi, setEnvoi] = useState(false);
  const [message, setMessage] = useState('');
  // Après l'envoi, le formulaire disparaît : le focus va sur la confirmation, pas dans le vide.
  const confirmation = useRef<HTMLParagraphElement>(null);
  const [aConfirmer, setAConfirmer] = useState(false);
  useEffect(() => {
    if (aConfirmer) confirmation.current?.focus();
  }, [aConfirmer]);

  async function promettre(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!choix || envoi) return;
    setEnvoi(true);
    let reussi = false;
    try {
      const reponse = await fetch('/api/promesses', {
        method: 'POST',
        headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
        body: JSON.stringify({ souvenir: choix }),
      });
      reussi = reponse.ok;
    } catch {
      reussi = false;
    }
    setEnvoi(false);
    if (reussi) {
      noterPromesse();
      setPromis(true);
      setMessage("C'est promis. Le musée s'en souviendra avec vous.");
      setAConfirmer(true);
      onPromis();
    } else {
      setMessage("Le musée ne répond pas pour l'instant.");
    }
  }

  return (
    <section className="sortie__promesse" aria-label="Votre promesse">
      {promis ? (
        !message && <p>Vous avez déjà fait votre promesse.</p>
      ) : (
        <form onSubmit={promettre}>
          <fieldset className="sortie__choix">
            <legend>Je me souviendrai de…</legend>
            {retenus.map((s) => (
              <label key={s.id} className="sortie__option">
                <input
                  type="radio"
                  name="promesse"
                  value={s.id}
                  checked={choix === s.id}
                  onChange={() => setChoix(s.id)}
                />
                <span>{s.titre}</span>
              </label>
            ))}
          </fieldset>
          <button type="submit" className="sortie__bouton" disabled={!choix || envoi}>
            Faire cette promesse
          </button>
        </form>
      )}
      <p ref={confirmation} role="status" tabIndex={-1}>
        {message}
      </p>
    </section>
  );
}

/** Le livre d'or : combien de visiteurs ont promis de se souvenir de chaque souvenir. */
function LivreDor({ version }: { version: number }) {
  const [promesses, setPromesses] = useState<Record<string, number> | null>(null);
  const [indisponible, setIndisponible] = useState(false);

  useEffect(() => {
    // `version` change après une promesse : le livre d'or se relit alors.
    void version;
    const controleur = new AbortController();
    fetch('/api/promesses', {
      headers: { Accept: 'application/json' },
      cache: 'no-store',
      signal: controleur.signal,
    })
      .then(async (reponse) => {
        if (!reponse.ok) throw new Error(`statut ${reponse.status}`);
        const corps = (await reponse.json()) as { promesses: Record<string, number> };
        setPromesses(corps.promesses);
        setIndisponible(false);
      })
      .catch(() => {
        if (!controleur.signal.aborted) setIndisponible(true);
      });
    return () => controleur.abort();
  }, [version]);

  const lignes = SOUVENIRS.map((s) => ({ souvenir: s, nombre: promesses?.[s.id] ?? 0 }))
    .filter((ligne) => ligne.nombre > 0)
    .sort((a, b) => b.nombre - a.nombre);

  return (
    <section className="sortie__livre" aria-labelledby="livre-dor">
      <h2 id="livre-dor">Le livre d'or</h2>
      {indisponible && !promesses ? (
        <p role="status">Le livre d'or ne répond pas pour l'instant.</p>
      ) : !promesses ? (
        <p role="status">Ouverture du livre d'or.</p>
      ) : null}
      {indisponible && promesses && <p role="status">Le compteur n'a pas pu être mis à jour.</p>}
      {!promesses ? null : lignes.length === 0 ? (
        <p>Personne n'a encore rien promis. Soyez la première ou le premier.</p>
      ) : (
        <ol className="sortie__promesses">
          {lignes.map(({ souvenir, nombre }) => (
            <li key={souvenir.id}>
              <LienVue to={`/souvenirs/${souvenir.id}`}>{souvenir.titre}</LienVue>
              <span>{nombre > 1 ? `${nombre} promesses` : '1 promesse'}</span>
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

/** La sortie : les souvenirs ravivés par ce visiteur, leurs traits réunis, la promesse et le livre d'or. */
export function PageSortie() {
  useTitre('Sortie');
  const { ravives } = useMemoire();
  const [version, setVersion] = useState(0);
  const relire = useCallback(() => setVersion((v) => v + 1), []);
  const retenus = ravives
    .map((id) => SOUVENIRS.find((s) => s.id === id))
    .filter((s): s is Souvenir => s !== undefined);

  if (retenus.length === 0) {
    return (
      <article className="sortie">
        <h1>Vous n'avez encore rien ravivé</h1>
        <p>Un souvenir ne tient que si quelqu'un le regarde. Commencez par le plus fragile.</p>
        <p>
          <LienVue to="/salles">Voir les salles</LienVue>
        </p>
        <LivreDor version={version} />
      </article>
    );
  }

  return (
    <article className="sortie">
      <h1>Ce que vous avez retenu</h1>
      <p>Vous avez ravivé {compte(retenus.length)} pendant votre visite.</p>

      <div
        className="sortie__dessin"
        role="img"
        aria-label={
          retenus.length > 1
            ? `Les traits de vos ${compte(retenus.length)}, réunis`
            : 'Le trait du souvenir ravivé'
        }
      >
        {retenus.map((s) => (
          <Trait key={s.id} souvenir={s} part={1} taille="grand" decoratif />
        ))}
      </div>

      {/* biome-ignore lint/a11y/noRedundantRoles: sans puces, Safari ne l'annonce plus comme une liste. */}
      <ul className="sortie__liste" role="list">
        {retenus.map((s) => (
          <li key={s.id}>
            <Trait souvenir={s} part={1} taille="petit" decoratif />
            <LienVue to={`/souvenirs/${s.id}`}>{s.titre}</LienVue>
            <span>{s.annee}</span>
          </li>
        ))}
      </ul>

      <Promesse retenus={retenus} onPromis={relire} />
      <LivreDor version={version} />
    </article>
  );
}
