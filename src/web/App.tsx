import { useEffect, useRef, useState } from 'react';
import { BrowserRouter, Route, Routes, useLocation } from 'react-router';
import { SALLES } from '../core/index.ts';
import { BarreHaut } from './composants/BarreHaut.tsx';
import { chargerDefis, type DefiMonte } from './defis.ts';
import { Garde } from './Garde.tsx';
import { FournisseurMemoire, useMemoire } from './memoire.tsx';
import { PageDefis } from './pages/Defis.tsx';
import { PageEphemere } from './pages/Ephemere.tsx';
import { FicheSouvenir } from './pages/FicheSouvenir.tsx';
import { PageGuidee } from './pages/Guidee.tsx';
import { Introuvable } from './pages/Introuvable.tsx';
import { PageRegistre } from './pages/Registre.tsx';
import { PageSalle } from './pages/Salle.tsx';
import { PageSalles } from './pages/Salles.tsx';
import { Seuil } from './pages/Seuil.tsx';
import { PageSortie } from './pages/Sortie.tsx';
import { FournisseurRideau, LienVue } from './transitions.tsx';
import { FournisseurRendu, useRendu } from './visite3d/useNiveau.ts';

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

/** Le plan du musée appartient aux Pages : la Scène, plein écran, n'a pas de pied. */
function Pied() {
  const { pathname } = useLocation();
  const { niveau } = useRendu();
  if (pathname === '/' && niveau !== 'galerie') return null;
  return (
    <footer className="pied">
      <nav aria-label="Plan du musée">
        <h2 className="surtitre">Plan du musée</h2>
        <ul className="pied__salles">
          <li>
            <LienVue to="/salles">Toutes les salles</LienVue>
          </li>
          <li>
            <LienVue to="/ephemere">Exposition éphémère</LienVue>
          </li>
          <li>
            <LienVue to="/guidee">Visite guidée</LienVue>
          </li>
          {SALLES.map((salle) => (
            <li key={salle.id}>
              <LienVue to={`/salles/${salle.id}`}>{salle.nom}</LienVue>
            </li>
          ))}
          <li>
            <LienVue to="/registre">Registre</LienVue>
          </li>
          <li>
            <LienVue to="/defis">Les défis</LienVue>
          </li>
          <li>
            <LienVue to="/sortie">Sortie et livre d'or</LienVue>
          </li>
        </ul>
      </nav>
      <p className="pied__mention">
        Nuit de l'Info 2026. Le musée ne demande ni compte ni donnée personnelle : il ne retient que
        les souvenirs.
      </p>
    </footer>
  );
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
        <FournisseurRendu>
          <FournisseurRideau>
            <SuiviDesPages />
            <a className="evitement" href="#contenu">
              Aller au contenu
            </a>
            {/* Les défis ont leur page : l'en-tête garde un seul lien vers elle. */}
            <BarreHaut liens={<LienVue to="/defis">Les défis</LienVue>} />
            <AvisMemoire />
            <main id="contenu" tabIndex={-1}>
              <Routes>
                <Route path="/" element={<Seuil />} />
                <Route path="/salles" element={<PageSalles />} />
                <Route path="/salles/:id" element={<PageSalle />} />
                <Route path="/souvenirs/:id" element={<FicheSouvenir />} />
                <Route path="/sortie" element={<PageSortie />} />
                <Route path="/registre" element={<PageRegistre />} />
                <Route path="/guidee" element={<PageGuidee />} />
                <Route path="/ephemere" element={<PageEphemere />} />
                <Route path="/defis" element={<PageDefis charges={defis} />} />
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
            <Pied />
            {widgets.map(({ nom, Widget }) =>
              Widget ? (
                <Garde key={nom} nom={nom} discret>
                  <Widget />
                </Garde>
              ) : null,
            )}
          </FournisseurRideau>
        </FournisseurRendu>
      </FournisseurMemoire>
    </BrowserRouter>
  );
}
