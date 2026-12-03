import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router';
import { Logo } from '../composants/Logo.tsx';
import { useTitre } from '../titre.ts';
import { LienVue } from '../transitions.tsx';
import { nomNiveau } from '../visite3d/niveau.ts';
import { useRendu } from '../visite3d/useNiveau.ts';
import { VisiteSeuil } from '../visite3d/VisiteSeuil.tsx';
import { ContenuSalles } from './Salles.tsx';

const NOM = 'Rémanence';
const LETTRES = Array.from(NOM, (lettre, rang) => ({ lettre, rang }));

/** Le nom écrit à la lumière : une lampe passe, les lettres restent allumées derrière elle. */
function NomLumiere() {
  return (
    <span className="nom-lumiere" aria-hidden="true">
      {LETTRES.map(({ lettre, rang }) => (
        <span key={rang} className="nom-lumiere__lettre" style={{ '--i': rang } as CSSProperties}>
          {lettre}
        </span>
      ))}
      <span className="nom-lumiere__lampe" />
    </span>
  );
}

/** Sans scène (pas de WebGL, ou galerie choisie) : le musée en pages, dès l'accueil. */
function SeuilGalerie() {
  const rendu = useRendu();
  return (
    <>
      <section className="seuil seuil--galerie" aria-labelledby="seuil-nom">
        <div className="seuil__titre">
          <Logo anime className="seuil__logo" />
          <div className="seuil__mots">
            <h1 id="seuil-nom" className="seuil__nom" aria-label={NOM}>
              <NomLumiere />
            </h1>
            <p className="seuil__sous-titre">Le musée des réussites de l'Humanité, 2006–2046</p>
            <p className="seuil__accueil">
              Vous revenez de 2046. Vos souvenirs s'effacent. Aidez-nous à les garder.
            </p>
          </div>
        </div>
        {rendu.webgl && (
          <div className="seuil__pied">
            <button
              type="button"
              className="reglages__entrer"
              onClick={() => rendu.choisir(rendu.conseille())}
            >
              <span className="reglages__lueur" aria-hidden="true" />
              Entrer dans la scène
            </button>
          </div>
        )}
      </section>
      <div className="seuil-suite">
        <ContenuSalles titre />
      </div>
    </>
  );
}

/** La Scène : un écran, plein, qui ne défile pas. */
function SeuilScene() {
  const rendu = useRendu();
  const { search } = useLocation();
  const mesure = new URLSearchParams(search).get('mesure') === '1';
  const haut = useRef<HTMLDivElement>(null);
  const compteur = useRef<HTMLSpanElement>(null);
  const [plonge, setPlonge] = useState(false);
  // La phrase d'accueil s'efface au premier geste et ne revient pas.
  const [accueilli, setAccueilli] = useState(false);

  // La page ne défile pas tant que la Scène est là.
  useEffect(() => {
    document.documentElement.classList.add('mode-scene');
    window.scrollTo(0, 0);
    return () => document.documentElement.classList.remove('mode-scene');
  }, []);

  // Une seule zone annoncée pour les messages de la scène ; ils restent six secondes.
  const [annonce, setAnnonce] = useState<{ texte: string; succes: boolean; n: number } | null>(
    null,
  );
  const annoncer = useCallback((texte: string, succes: boolean) => {
    setAnnonce((a) => ({ texte, succes, n: (a?.n ?? 0) + 1 }));
    // Un message répond à un geste : la phrase d'accueil laisse la place.
    setAccueilli(true);
  }, []);
  useEffect(() => {
    if (!annonce) return;
    const minuterie = window.setTimeout(() => setAnnonce(null), 6000);
    return () => window.clearTimeout(minuterie);
  }, [annonce]);

  // Le dernier recours (un cran de niveau) attend que le visiteur ait quitté le souvenir.
  const plongeCourant = useRef(plonge);
  plongeCourant.current = plonge;
  const mesureEnAttente = useRef<number | null>(null);
  const { mesurer } = rendu;
  const surMesure = useCallback(
    (images: number) => {
      if (plongeCourant.current) mesureEnAttente.current = images;
      else mesurer(images);
    },
    [mesurer],
  );
  useEffect(() => {
    if (plonge || mesureEnAttente.current === null) return;
    const images = mesureEnAttente.current;
    mesureEnAttente.current = null;
    mesurer(images);
  }, [plonge, mesurer]);

  const interagir = useCallback(() => setAccueilli(true), []);

  if (rendu.niveau === 'galerie') return null;

  return (
    <section
      className={`seuil seuil--scene${plonge ? ' seuil--plonge' : ''}${accueilli ? ' seuil--accueilli' : ''}`}
      aria-labelledby="seuil-nom"
    >
      <LienVue to="/salles" className="seuil__passer">
        Visiter en pages
      </LienVue>
      <h1 id="seuil-nom" className="visuellement-cache">
        Rémanence, la scène du musée
      </h1>
      <div ref={haut} className="seuil__haut">
        <p className="seuil__accueil">
          Vous revenez de 2046. Vos souvenirs s'effacent. Aidez-nous à les garder.
        </p>
      </div>

      <VisiteSeuil
        key={`${rendu.niveau}-${rendu.reduit}`}
        niveau={rendu.niveau}
        mouvementReduit={rendu.reduit}
        haut={accueilli ? null : haut}
        compteur={compteur}
        onMesure={surMesure}
        onPerte={rendu.perdre}
        onPlonge={setPlonge}
        onInteraction={interagir}
        annoncer={annoncer}
      />

      {mesure && (
        <p className="mesure">
          <span>{nomNiveau(rendu.niveau)}</span>
          {' · '}
          <span ref={compteur} className="mesure__images" />
        </p>
      )}
      <p
        className={`annonce cadre${annonce ? ' annonce--visible' : ''}${annonce && !annonce.succes ? ' annonce--echec' : ''}`}
        role="status"
      >
        {annonce?.texte}
      </p>
    </section>
  );
}

export function Seuil() {
  useTitre(null);
  const { niveau } = useRendu();
  return niveau === 'galerie' ? <SeuilGalerie /> : <SeuilScene />;
}
