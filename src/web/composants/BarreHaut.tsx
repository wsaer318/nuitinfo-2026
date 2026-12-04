import { type ReactNode, useEffect, useId, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { LienVue } from '../transitions.tsx';
import { NIVEAUX, type Niveau } from '../visite3d/niveau.ts';
import { useRendu } from '../visite3d/useNiveau.ts';
import { Logo } from './Logo.tsx';

/**
 * La barre du haut, la même partout : le nom (retour à la Scène), le commutateur
 * Scène | Pages qui garde la place, les réglages et l'aide.
 */

/** Où mènent les deux positions du commutateur, d'après l'adresse courante. */
function destinations(pathname: string, search: string): { scene: string; pages: string } {
  const params = new URLSearchParams(search);
  if (pathname === '/') {
    const souvenir = params.get('souvenir');
    const salle = params.get('salle');
    if (souvenir) return { scene: `/?souvenir=${souvenir}`, pages: `/souvenirs/${souvenir}` };
    if (salle) return { scene: `/?salle=${salle}`, pages: `/salles/${salle}` };
    return { scene: '/', pages: '/salles' };
  }
  const salle = pathname.match(/^\/salles\/([^/]+)$/)?.[1];
  if (salle) return { scene: `/?salle=${salle}`, pages: pathname };
  const souvenir = pathname.match(/^\/souvenirs\/([^/]+)$/)?.[1];
  if (souvenir) return { scene: `/?souvenir=${souvenir}`, pages: pathname };
  return { scene: '/', pages: pathname === '/salles' ? pathname : '/salles' };
}

/** Un petit cadre ouvert par un bouton : croix, clic en dehors et Échap le ferment. */
function Panneau({
  libelle,
  icone,
  titre,
  children,
}: {
  libelle: string;
  icone: ReactNode;
  titre: string;
  children: ReactNode;
}) {
  const [ouvert, setOuvert] = useState(false);
  const bloc = useRef<HTMLDivElement>(null);
  const bouton = useRef<HTMLButtonElement>(null);
  const cadre = useRef<HTMLDivElement>(null);
  const id = useId();

  useEffect(() => {
    if (!ouvert) return;
    cadre.current?.focus({ preventScroll: true });
    const dehors = (e: PointerEvent) => {
      if (bloc.current && !bloc.current.contains(e.target as Node)) setOuvert(false);
    };
    const touche = (e: KeyboardEvent) => {
      if (e.key !== 'Escape') return;
      e.stopPropagation();
      setOuvert(false);
      bouton.current?.focus();
    };
    document.addEventListener('pointerdown', dehors);
    document.addEventListener('keydown', touche, true);
    return () => {
      document.removeEventListener('pointerdown', dehors);
      document.removeEventListener('keydown', touche, true);
    };
  }, [ouvert]);

  return (
    <div ref={bloc} className="panneau">
      <button
        ref={bouton}
        type="button"
        className="barre__bouton"
        aria-expanded={ouvert}
        aria-controls={id}
        onClick={() => setOuvert((o) => !o)}
      >
        <span className="barre__icone" aria-hidden="true">
          {icone}
        </span>
        <span className="barre__libelle">{libelle}</span>
      </button>
      {ouvert && (
        <div
          ref={cadre}
          id={id}
          className="panneau__cadre cadre"
          role="dialog"
          aria-label={titre}
          tabIndex={-1}
        >
          <div className="panneau__tete">
            <h2 className="panneau__titre">{titre}</h2>
            <button
              type="button"
              className="croix"
              aria-label={`Fermer : ${titre}`}
              onClick={() => {
                setOuvert(false);
                bouton.current?.focus();
              }}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          {children}
        </div>
      )}
    </div>
  );
}

function Reglages() {
  const rendu = useRendu();
  return (
    <div className="reglages">
      {rendu.webgl ? (
        <label className="reglages__ligne">
          <span>Rendu de la scène</span>
          <select value={rendu.niveau} onChange={(e) => rendu.choisir(e.target.value as Niveau)}>
            {NIVEAUX.map((n) => (
              <option key={n.id} value={n.id}>
                {n.nom}
              </option>
            ))}
          </select>
        </label>
      ) : (
        <p>Cet appareil n'affiche pas la scène en relief : le musée se visite en pages.</p>
      )}
      {rendu.webgl && !rendu.manuel && (
        <p className="reglages__note">Choisi automatiquement pour cet appareil.</p>
      )}
      <label className="reglages__case">
        <input
          type="checkbox"
          checked={rendu.calme}
          onChange={(e) => rendu.calmer(e.target.checked)}
        />
        <span>Moins d'animations</span>
      </label>
    </div>
  );
}

function Aide() {
  return (
    <dl className="aide">
      <div>
        <dt>Marcher</dt>
        <dd>
          ↑ et ↓ (ou Z et S) pour avancer et reculer, Q et D pour un pas de côté, Maj pour presser
          le pas ; ou un clic sur le sol pour y aller.
        </dd>
      </div>
      <div>
        <dt>Regarder autour de soi</dt>
        <dd>
          ← et → pour tourner ; ou glisser sur la scène, dans tous les sens. « Vue d'ensemble »
          ramène le regard.
        </dd>
      </div>
      <div>
        <dt>Changer de salle</dt>
        <dd>Les flèches ‹ › et le nom de la salle, en bas ; ou Page préc. et Page suiv.</dd>
      </div>
      <div>
        <dt>Voyager dans le temps</dt>
        <dd>Les points de la ligne 2006–2046, ou glisser le long de la ligne.</dd>
      </div>
      <div>
        <dt>Approcher un souvenir</dt>
        <dd>Cliquer sur son trait, sur son point, ou le choisir dans la liste.</dd>
      </div>
      <div>
        <dt>Raviver</dt>
        <dd>
          Un simple clic sur « Maintenir pour raviver » ; ou garder l'appui, sur le bouton ou sur le
          trait, jusqu'au bout. Un appui lâché en route ne ravive pas.
        </dd>
      </div>
      <div>
        <dt>S'approcher, reculer</dt>
        <dd>La molette ou les boutons + et − ; « Vue d'ensemble » ramène le cadrage.</dd>
      </div>
      <div>
        <dt>Au clavier</dt>
        <dd>
          Tab parcourt les commandes ; les flèches marchent et tournent ; Page préc. et Page suiv.
          changent de salle ; Espace maintenue ravive ; Échap ferme.
        </dd>
      </div>
      <div>
        <dt>Les défis de l'équipe</dt>
        <dd>
          La page « Les défis », dans la barre du haut ou dans le plan du musée, en bas des Pages.
        </dd>
      </div>
    </dl>
  );
}

export function BarreHaut({ liens }: { liens: ReactNode }) {
  const { pathname, search } = useLocation();
  const { scene, pages } = destinations(pathname, search);
  const surScene = pathname === '/';

  return (
    <header className="bandeau barre">
      <nav className="barre__gauche" aria-label="Navigation principale">
        <LienVue to="/" className="bandeau__nom">
          <Logo className="bandeau__logo" />
          Rémanence
        </LienVue>
        {liens}
      </nav>
      <nav className="commutateur" aria-label="Façon de visiter">
        <LienVue
          to={scene}
          className="commutateur__choix"
          aria-current={surScene ? 'page' : undefined}
        >
          Scène
        </LienVue>
        <LienVue
          to={pages}
          className="commutateur__choix"
          aria-current={surScene ? undefined : 'page'}
        >
          Pages
        </LienVue>
      </nav>
      <div className="barre__droite">
        <Panneau libelle="Réglages" icone="⚙" titre="Réglages">
          <Reglages />
        </Panneau>
        <Panneau libelle="Aide" icone="?" titre="Les gestes du musée">
          <Aide />
        </Panneau>
      </div>
    </header>
  );
}
