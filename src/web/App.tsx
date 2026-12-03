import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Link, Route, Routes, useLocation } from 'react-router';
import { SALLES } from '../core/index.ts';
import { chargerDefis, type DefiMonte } from './defis.ts';
import { Garde } from './Garde.tsx';
import { FournisseurMemoire, useMemoire } from './memoire.tsx';
import { FicheSouvenir } from './pages/FicheSouvenir.tsx';
import { Introuvable } from './pages/Introuvable.tsx';
import { PageSalle } from './pages/Salle.tsx';
import { Seuil } from './pages/Seuil.tsx';

/**
 * À chaque changement de page (pas au premier affichage), on remonte en haut et
 * on place le focus sur le contenu, pour que clavier et lecteur d'écran suivent.
 */
function SuiviDesPages() {
  const { pathname } = useLocation();
  const precedent = useRef<string | null>(null);
  useEffect(() => {
    const premier = precedent.current === null;
    if (precedent.current === pathname) return;
    precedent.current = pathname;
    if (premier) return;
    window.scrollTo(0, 0);
    document.getElementById('contenu')?.focus({ preventScroll: true });
  }, [pathname]);
  return null;
}

function AvisMemoire() {
  const { indisponible, memoire } = useMemoire();
  if (!indisponible || !memoire) return null;
  return (
    <p className="avis" role="status">
      La mémoire commune ne répond plus : les états affichés peuvent dater de quelques minutes.
    </p>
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
      <FournisseurMemoire>
        <SuiviDesPages />
        <a className="evitement" href="#contenu">
          Aller au contenu
        </a>
        <header className="bandeau">
          <nav aria-label="Navigation principale">
            <ul className="bandeau__liens">
              <li>
                <Link to="/" className="bandeau__nom">
                  Rémanence
                </Link>
              </li>
              {pages.map((d) => (
                <li key={d.nom}>
                  <Link to={`/defis/${d.nom}`}>{d.titre}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <AvisMemoire />
        </header>
        <main id="contenu" tabIndex={-1}>
          <Routes>
            <Route path="/" element={<Seuil />} />
            <Route path="/salles/:id" element={<PageSalle />} />
            <Route path="/souvenirs/:id" element={<FicheSouvenir />} />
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
        <footer className="pied">
          <nav aria-label="Plan du musée">
            <h2 className="surtitre">Plan du musée</h2>
            <ul className="pied__salles">
              {SALLES.map((salle) => (
                <li key={salle.id}>
                  <Link to={`/salles/${salle.id}`}>{salle.nom}</Link>
                </li>
              ))}
            </ul>
          </nav>
          <p className="pied__mention">
            Nuit de l'Info 2026. Le musée ne demande ni compte ni donnée personnelle : il ne retient
            que les souvenirs.
          </p>
        </footer>
        {widgets.map(({ nom, Widget }) =>
          Widget ? (
            <Garde key={nom} nom={nom} discret>
              <Widget />
            </Garde>
          ) : null,
        )}
      </FournisseurMemoire>
    </BrowserRouter>
  );
}
