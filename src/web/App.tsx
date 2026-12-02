import { useEffect, useState } from 'react';
import { BrowserRouter, Link, Route, Routes } from 'react-router';
import type { Etat } from '../core/index.ts';
import { chargerDefis, type DefiMonte } from './defis.ts';
import { Garde } from './Garde.tsx';

function Accueil() {
  const [etat, setEtat] = useState<Etat | null>(null);
  const [erreur, setErreur] = useState(false);

  useEffect(() => {
    fetch('/api/etat')
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then(setEtat)
      .catch(() => setErreur(true));
  }, []);

  return (
    <section>
      <h1>{etat?.projet ?? "Nuit de l'Info 2026"}</h1>
      {etat && <p>{etat.message}</p>}
      {erreur && <p role="alert">Le serveur ne répond pas. Lance « npm run dev ».</p>}
    </section>
  );
}

function Introuvable() {
  return (
    <section>
      <h1>Page introuvable</h1>
      <p>
        <Link to="/">Revenir à l'accueil</Link>
      </p>
    </section>
  );
}

export function App() {
  // `null` tant que les défis ne sont pas chargés : on ne peut pas encore dire
  // qu'une adresse `/defis/...` est introuvable.
  const [defis, setDefis] = useState<DefiMonte[] | null>(null);

  useEffect(() => {
    chargerDefis().then(setDefis);
  }, []);

  const pages = (defis ?? []).filter((d) => d.Page);
  const widgets = (defis ?? []).filter((d) => d.Widget);

  return (
    <BrowserRouter>
      <header>
        <nav aria-label="Navigation principale">
          <Link to="/">Accueil</Link>
          {pages.map((d) => (
            <Link key={d.nom} to={`/defis/${d.nom}`}>
              {d.titre}
            </Link>
          ))}
        </nav>
      </header>
      <main>
        <Routes>
          <Route path="/" element={<Accueil />} />
          {pages.map(({ nom, Page }) =>
            Page ? (
              <Route
                key={nom}
                path={`/defis/${nom}`}
                element={
                  <Garde nom={nom}>
                    <Page />
                  </Garde>
                }
              />
            ) : null,
          )}
          <Route path="*" element={defis ? <Introuvable /> : null} />
        </Routes>
      </main>
      {widgets.map(({ nom, Widget }) =>
        Widget ? (
          <Garde key={nom} nom={nom} discret>
            <Widget />
          </Garde>
        ) : null,
      )}
    </BrowserRouter>
  );
}
