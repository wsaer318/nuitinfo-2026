import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router';
import { SOUVENIRS, type Visite } from '../../core/index.ts';
import { useMemoire } from '../memoire.tsx';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';

const PROVENANCES: Record<Visite['provenance'], string> = {
  pages: 'les pages',
  visite3d: 'la scène 3D',
  terminal: 'le terminal',
  assistant: 'un assistant',
};
const DATE = new Intl.DateTimeFormat('fr-FR', { dateStyle: 'short' });
const HEURE = new Intl.DateTimeFormat('fr-FR', { timeStyle: 'medium' });

function Concordance({ nombre, compteur }: { nombre: number; compteur: number | null }) {
  const visites = nombre === 1 ? '1 visite listée' : `${nombre} visites listées`;
  if (compteur === null) return <p>{visites}, compteur indisponible.</p>;

  const ravivages = compteur === 1 ? '1 ravivage affiché' : `${compteur} ravivages affichés`;
  return (
    <p>
      {visites}, {ravivages} : les deux nombres{' '}
      {nombre === compteur ? 'concordent' : 'ne concordent pas'}.
    </p>
  );
}

export function PageRegistre() {
  useTitre('Registre');
  const { memoire } = useMemoire();
  const [params] = useSearchParams();
  const filtre = SOUVENIRS.find((souvenir) => souvenir.id === params.get('souvenir'));
  const [visites, setVisites] = useState<Visite[] | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    const arret = new AbortController();
    fetch('/api/visites', { signal: arret.signal })
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error(String(r.status)))))
      .then((d: { visites: Visite[] }) => setVisites(d.visites))
      .catch(() => {
        if (!arret.signal.aborted) setErreur(true);
      });
    return () => arret.abort();
  }, []);

  const groupes = (filtre ? [filtre] : SOUVENIRS)
    .map((souvenir) => ({
      souvenir,
      visites: (visites ?? []).filter((visite) => visite.souvenir === souvenir.id),
      compteur: memoire?.souvenirs[souvenir.id]?.ravivages ?? null,
    }))
    .filter((groupe) => groupe.visites.length > 0);

  return (
    <article className="registre">
      <nav className="fil" aria-label="Fil d'Ariane">
        <ol className="fil__chemin">
          <li>
            <LienVue to="/salles">Les salles</LienVue>
          </li>
          <li aria-current="page">Registre</li>
        </ol>
      </nav>
      <h1>Le registre</h1>
      {filtre && (
        <p>
          <LienVue to="/registre">Voir tout le registre</LienVue>
        </p>
      )}
      <p>
        Chaque ravivage accepté ajoute une visite ci-dessous et 1 au compteur du souvenir. La même
        session ne compte qu’une fois par souvenir en dix minutes.
      </p>
      {visites && (
        <p>
          {visites.length} {visites.length === 1 ? 'visite comptée' : 'visites comptées'} depuis
          l’ouverture du musée.
        </p>
      )}
      <div role="status">
        {!visites && !erreur && <p>Lecture du registre…</p>}
        {erreur && <p>Le musée ne répond pas pour l’instant.</p>}
        {filtre && visites && groupes.length === 0 && (
          <p>Ce souvenir n'a encore jamais été ravivé.</p>
        )}
        {!filtre && visites?.length === 0 && (
          <p>
            Aucune visite comptée pour l’instant. <LienVue to="/salles">Voir les salles</LienVue>
          </p>
        )}
      </div>
      {groupes.map(({ souvenir, visites: lignes, compteur }) => (
        <section className="cadre registre__souvenir" key={souvenir.id}>
          <h2>
            <LienVue to={`/souvenirs/${souvenir.id}`}>{souvenir.titre}</LienVue>
          </h2>
          <table>
            <caption>Visites comptées pour « {souvenir.titre} »</caption>
            <thead>
              <tr>
                <th scope="col">Identifiant</th>
                <th scope="col">Date</th>
                <th scope="col">Heure</th>
                <th scope="col">Provenance</th>
              </tr>
            </thead>
            <tbody>
              {lignes.map((visite) => (
                <tr key={visite.id}>
                  <td>{visite.id}</td>
                  <td>{DATE.format(visite.quand)}</td>
                  <td>{HEURE.format(visite.quand)}</td>
                  <td>{PROVENANCES[visite.provenance]}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <Concordance nombre={lignes.length} compteur={compteur} />
        </section>
      ))}
    </article>
  );
}
