import './style.css';
import { type FormEvent, useEffect, useState } from 'react';
import { SOUVENIRS, type Visite } from '../../core/index.ts';
import { LienVue } from '../../web/transitions.tsx';
import type { DefiWeb } from '../types.ts';
import type { Cas } from './cas.ts';
import { CHOIX, type Choix, type Decision, MOTIFS, MOTIFS_PAR_CHOIX } from './decisions.ts';
import type { Resultat } from './resultat.ts';

const PROVENANCES: Record<Visite['provenance'], string> = {
  pages: 'les pages',
  visite3d: 'la scène 3D',
  terminal: 'le terminal',
  assistant: 'un assistant',
};
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });
const HEURE = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' });

function nombreDeRavivages(nombre: number): string {
  return nombre === 1 ? '1 ravivage' : `${nombre} ravivages`;
}

function TableauVisites({
  visites,
  titre,
  double,
}: {
  visites: readonly Visite[];
  titre: string;
  double?: number;
}) {
  return (
    <div className="dd-tableau">
      <table>
        <caption>{titre}</caption>
        <thead>
          <tr>
            <th scope="col">Identifiant</th>
            <th scope="col">Date</th>
            <th scope="col">Heure</th>
            <th scope="col">Provenance</th>
          </tr>
        </thead>
        <tbody>
          {visites.map((visite, index) => (
            // biome-ignore lint/suspicious/noArrayIndexKey: Un rejeu peut répéter le même identifiant de visite.
            <tr key={`${visite.id}-${index}`}>
              <td>
                {visite.id}
                {index === double && <strong> · en double</strong>}
              </td>
              <td>{DATE.format(visite.quand)}</td>
              <td>{HEURE.format(visite.quand)}</td>
              <td>{PROVENANCES[visite.provenance]}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function DonneesSources({ premier }: { premier: NonNullable<Resultat['premier']> }) {
  const nombre = premier.visites.length;
  return (
    <section className="cadre dd-section">
      <h2 className="surtitre">Les données sources</h2>
      <TableauVisites
        visites={premier.visites}
        titre={`Visites comptées pour « ${premier.titre} »`}
      />
      <p>
        {nombre === 1 ? '1 visite listée' : `${nombre} visites listées`},{' '}
        {nombreDeRavivages(premier.ravivages)} {premier.ravivages === 1 ? 'affiché' : 'affichés'} :
        les deux nombres {nombre === premier.ravivages ? 'concordent' : 'ne concordent pas'}.
      </p>
    </section>
  );
}

const API = '/api/defis/data-detective';
const LIBELLES: Record<Choix, string> = {
  accepte: 'Accepter la correction',
  'a-verifier': 'Laisser à vérifier',
};
const ERREUR_RESEAU = 'Le musée ne répond pas pour l’instant.';

async function lireDecisions(signal?: AbortSignal): Promise<Decision[]> {
  const reponse = await fetch(`${API}/decisions`, { signal });
  if (!reponse.ok) throw new Error(String(reponse.status));
  const { decisions }: { decisions: Decision[] } = await reponse.json();
  return decisions;
}

function Rejeu() {
  const [cas, setCas] = useState<Cas | null>(null);
  const [choix, setChoix] = useState<Choix | ''>('');
  const [motif, setMotif] = useState('');
  const [occupe, setOccupe] = useState(false);
  const [message, setMessage] = useState('');
  const [decisions, setDecisions] = useState<Decision[] | null>(null);
  const [erreurListe, setErreurListe] = useState(false);
  const anomalie = cas?.controle.anomalies.at(-1);

  useEffect(() => {
    const arret = new AbortController();
    lireDecisions(arret.signal)
      .then(setDecisions)
      .catch(() => {
        if (!arret.signal.aborted) setErreurListe(true);
      });
    return () => arret.abort();
  }, []);

  async function rejouer() {
    setOccupe(true);
    setMessage('');
    try {
      const reponse = await fetch(`${API}/cas`, { method: 'POST' });
      if (!reponse.ok) throw new Error(String(reponse.status));
      const nouveau: Cas = await reponse.json();
      setCas(nouveau);
      setChoix('');
      setMotif('');
    } catch {
      setMessage(ERREUR_RESEAU);
    } finally {
      setOccupe(false);
    }
  }

  async function enregistrer(evenement: FormEvent<HTMLFormElement>) {
    evenement.preventDefault();
    if (!cas || !choix || !motif || occupe) return;

    setOccupe(true);
    setMessage('');
    try {
      const reponse = await fetch(`${API}/decisions`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cas: cas.id, choix, motif }),
      });
      if (!reponse.ok) throw new Error(String(reponse.status));
      setChoix('');
      setMotif('');
      setMessage('Décision enregistrée.');
      try {
        setDecisions(await lireDecisions());
        setErreurListe(false);
      } catch {
        setErreurListe(true);
      }
    } catch {
      setMessage(ERREUR_RESEAU);
    } finally {
      setOccupe(false);
    }
  }

  return (
    <>
      <section className="cadre dd-section">
        <h2 className="surtitre">Et si une visite était comptée deux fois ?</h2>
        <button className="dd-bouton" type="button" onClick={rejouer} disabled={occupe}>
          Rejouer une visite en double
        </button>
        {cas && (
          <>
            {cas.exemple && (
              <p>Le musée n’a encore aucune visite : ce cas utilise trois visites d’exemple.</p>
            )}
            <div className="dd-comparaison">
              <p>Affiché : {nombreDeRavivages(cas.controle.total)}</p>
              <p>Après correction : {nombreDeRavivages(cas.controle.totalCorrige)}</p>
            </div>
            <TableauVisites
              visites={cas.visites}
              titre={`Visites du cas rejoué pour « ${cas.titre} »`}
              double={cas.visites.length - 1}
            />
            {anomalie && <p>{anomalie.explication}</p>}
            <form className="dd-formulaire" onSubmit={enregistrer}>
              <fieldset disabled={occupe}>
                <legend>Décision</legend>
                {CHOIX.map((valeur) => (
                  <label className="dd-choix" key={valeur}>
                    <input
                      type="radio"
                      name="dd-decision"
                      value={valeur}
                      checked={choix === valeur}
                      onChange={() => {
                        setChoix(valeur);
                        if (!(MOTIFS_PAR_CHOIX[valeur] as readonly string[]).includes(motif)) {
                          setMotif('');
                        }
                      }}
                    />
                    {LIBELLES[valeur]}
                  </label>
                ))}
              </fieldset>
              <label>
                Motif
                <select
                  required
                  value={motif}
                  onChange={(e) => setMotif(e.target.value)}
                  disabled={occupe || !choix}
                >
                  <option value="">
                    {choix ? 'Choisir un motif' : 'Choisissez d’abord une décision'}
                  </option>
                  {(choix ? MOTIFS_PAR_CHOIX[choix] : []).map((id) => (
                    <option key={id} value={id}>
                      {MOTIFS[id]}
                    </option>
                  ))}
                </select>
              </label>
              <button className="dd-bouton" type="submit" disabled={!choix || !motif || occupe}>
                Enregistrer ma décision
              </button>
            </form>
          </>
        )}
        <p role="status">{message}</p>
      </section>
      <section className="cadre dd-section">
        <h2 className="surtitre">Décisions enregistrées</h2>
        <p role="status">{erreurListe ? ERREUR_RESEAU : null}</p>
        {!decisions && !erreurListe && <p>Lecture des décisions…</p>}
        {decisions?.length === 0 && !erreurListe && <p>Aucune décision pour l’instant.</p>}
        {!!decisions?.length && (
          <ul className="dd-decisions">
            {decisions.map((decision, index) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: Les decisions n'ont pas d'identifiant unique.
              <li key={`${decision.cas}-${decision.quand}-${index}`}>
                <p>
                  <time dateTime={new Date(decision.quand).toISOString()}>
                    {DATE.format(decision.quand)} à {HEURE.format(decision.quand)}
                  </time>
                  {' · '}
                  {SOUVENIRS.find(({ id }) => id === decision.souvenir)?.titre ?? decision.souvenir}
                  {' · '}
                  {decision.initial} → {decision.corrige}
                </p>
                <p>
                  {LIBELLES[decision.choix]} · {MOTIFS[decision.motif]}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>
    </>
  );
}

function Page() {
  const [donnees, setDonnees] = useState<Resultat | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const arret = new AbortController();
    fetch('/api/defis/data-detective/resultat', { signal: arret.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: Resultat) => setDonnees(d))
      .catch(() => {
        if (!arret.signal.aborted) setErreur(true);
      });
    return () => arret.abort();
  }, []);

  const premier = donnees?.premier;

  return (
    <article className="dd-page">
      <header className="dd-entete">
        <h1>Peut-on se fier à ce chiffre ?</h1>
        <p>
          Le musée affiche un nombre de ravivages pour chaque souvenir. Voici d’où vient ce chiffre.
        </p>
      </header>
      <div role="status">
        {!donnees && !erreur && <p>Lecture du journal…</p>}
        {erreur && <p>Le musée ne répond pas pour l’instant.</p>}
        {donnees && !premier && (
          <p>
            Aucun souvenir n’a encore été ravivé : ravivez-en un, puis revenez.{' '}
            <LienVue to="/salles">Voir les salles</LienVue>
          </p>
        )}
      </div>
      {donnees && (
        <>
          {premier && (
            <section className="cadre dd-section">
              <h2 className="surtitre">Le résultat</h2>
              <p>
                Le souvenir le plus ravivé :{' '}
                <LienVue to={`/souvenirs/${premier.souvenir}`}>{premier.titre}</LienVue> —{' '}
                {nombreDeRavivages(premier.ravivages)}.
              </p>
              <ol className="dd-classement">
                {donnees.classement.map((ligne) => (
                  <li key={ligne.souvenir}>
                    {ligne.titre} — {nombreDeRavivages(ligne.ravivages)}
                  </li>
                ))}
              </ol>
            </section>
          )}
          <section className="cadre dd-section">
            <h2 className="surtitre">La règle de calcul</h2>
            <p>{donnees.regle}</p>
          </section>
          {premier && <DonneesSources premier={premier} />}
        </>
      )}
      <Rejeu />
    </article>
  );
}

const defi: DefiWeb = { titre: 'Data Detective', Page };

export default defi;
