import './style.css';
import { useEffect, useState } from 'react';
import type { Visite } from '../../core/index.ts';
import { LienVue } from '../../web/transitions.tsx';
import type { DefiWeb } from '../types.ts';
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

function DonneesSources({ premier }: { premier: NonNullable<Resultat['premier']> }) {
  const nombre = premier.visites.length;
  return (
    <section className="cadre dd-section">
      <h2 className="surtitre">Les données sources</h2>
      <div className="dd-tableau">
        <table>
          <caption>Visites comptées pour « {premier.titre} »</caption>
          <thead>
            <tr>
              <th scope="col">Identifiant</th>
              <th scope="col">Date</th>
              <th scope="col">Heure</th>
              <th scope="col">Provenance</th>
            </tr>
          </thead>
          <tbody>
            {premier.visites.map((visite) => (
              <tr key={visite.id}>
                <td>{visite.id}</td>
                <td>{DATE.format(visite.quand)}</td>
                <td>{HEURE.format(visite.quand)}</td>
                <td>{PROVENANCES[visite.provenance]}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p>
        {nombre === 1 ? '1 visite listée' : `${nombre} visites listées`},{' '}
        {nombreDeRavivages(premier.ravivages)} {premier.ravivages === 1 ? 'affiché' : 'affichés'} :
        les deux nombres {nombre === premier.ravivages ? 'concordent' : 'ne concordent pas'}.
      </p>
    </section>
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
    </article>
  );
}

const defi: DefiWeb = { titre: 'Data Detective', Page };

export default defi;
