import {
  type KeyboardEvent as KeyboardEventReact,
  type PointerEvent as PointerEventReact,
  type RefObject,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useLocation, useNavigate, useSearchParams } from 'react-router';
import { natureDe, plusMenaces, SALLES, SOUVENIRS, type Souvenir } from '../../core/index.ts';
import { messageRavivage } from '../composants/BoutonRaviver.tsx';
import { Etat } from '../composants/Etat.tsx';
import { Mention } from '../composants/Mention.tsx';
import { lancerOnde } from '../composants/onde.ts';
import { useMemoire } from '../memoire.tsx';
import { LienNoir } from '../transitions.tsx';
import { espacerPoints } from './cadrage.ts';
import {
  ARRETEE,
  avancer,
  demarrer,
  dureePhase,
  type EtatGuide,
  etapesGuidee,
  pause,
  quitter,
  reprendre,
  restant,
  retenir,
  suivant,
  vue,
} from './guide.ts';
import { APPUI_INTERROMPU, type NiveauScene } from './niveau.ts';
import { disposer } from './plan.ts';
// Uniquement des types : three.js reste hors du lot initial.
import type { Guidage, RappelsScene, Scene } from './scene.ts';
import { minuter } from './travelling.ts';

/**
 * La Scène, côté React. Des zones fixes, chacune son rôle : le canevas au centre,
 * le rail des salles et la ligne du temps en bas, la pastille du plus fragile en bas
 * à gauche, la liste en tiroir à gauche, le cartel à droite. L'état est dans l'adresse :
 * `/?salle=explorer`, `/?souvenir=…`.
 */

interface Props {
  niveau: NiveauScene;
  mouvementReduit: boolean;
  /** La phrase d'accueil, tant qu'elle est là : le musée se pose en dessous. */
  haut: RefObject<HTMLElement | null> | null;
  compteur: RefObject<HTMLElement | null>;
  onMesure: (images: number) => void;
  onPerte: () => void;
  onPlonge: (plonge: boolean) => void;
  /** Le premier geste du visiteur : la phrase d'accueil s'efface. */
  onInteraction: () => void;
  /** Annonce un message dans la zone `aria-live` de la Scène. */
  annoncer: (texte: string, succes: boolean) => void;
}

const ANNEE_DEBUT = 2006;
const ANNEE_FIN = 2046;
const BASCULE = 2027;
/** Sous cette largeur, le tiroir et le cartel ne tiennent pas ensemble. */
const LARGEUR_DEUX_CADRES = 1100;

const INTERACTIFS = 'a, button, input, select, textarea, summary, [contenteditable="true"]';

/**
 * Le trajet de la visite guidée : de 2006 à 2046, toutes salles confondues, depuis le
 * parvis. Chaque trajet dure le temps de son chemin dans l'édifice.
 */
const ETAPES = minuter(etapesGuidee(SOUVENIRS, SALLES), disposer(SOUVENIRS, SALLES));

/** Le brouillard de l'arrivée se dissipe en trois secondes (style.css, `.brume--dissipee`). */
const BRUME_DISSIPATION = 3200;
const BRUME_DISSIPATION_REDUITE = 700;
/** Au-delà, le musée tarde trop : le brouillard se lève quand même. */
const BRUME_MAX = 20_000;

/**
 * La visite survit au changement de niveau de rendu : si l'appareil peine, ou si le
 * visiteur change de rendu dans les réglages, la Scène se recrée avec un autre niveau.
 * Revenir sur la Scène au même niveau, lui, repart d'une visite arrêtée.
 */
let guideGarde: {
  etat: EtatGuide;
  niveau: NiveauScene;
  reduit: boolean;
  quittee: number | null;
} | null = null;

/**
 * Entré une fois, on reste dedans : la Scène recréée (autre niveau de rendu) ou revue
 * après une fiche reprend à l'intérieur, et l'adresse reprend sa salle. « Sortir du musée »
 * remet ce drapeau à faux.
 */
let dejaEntre = false;
/** Le brouillard de l'arrivée s'est levé : il ne revient pas avant le prochain chargement. */
let brumeLevee = false;

/** Les commandes de la visite guidée : en haut à gauche, sous la barre ou la phrase d'accueil. */
const STYLE_GUIDE = {
  position: 'absolute',
  top: 'calc(var(--haut-scene, 4rem) + 0.5rem)',
  left: 'max(0.75rem, env(safe-area-inset-left))',
  zIndex: 4,
  display: 'flex',
  flexDirection: 'column',
  gap: '0.25rem',
  maxWidth: 'calc(100% - 1.5rem)',
  padding: '0.35rem',
  borderRadius: '1.1rem',
} as const;
const STYLE_GUIDE_BOUTONS = { display: 'flex', flexWrap: 'wrap', gap: '0.35rem' } as const;
const STYLE_GUIDE_TEXTE = {
  margin: 0,
  padding: '0.15rem 0.5rem 0',
  fontSize: '0.9375rem',
  color: 'var(--texte-2)',
} as const;

function parSalle(salle: string): Souvenir[] {
  return SOUVENIRS.filter((s) => s.salle === salle).sort((a, b) => a.annee - b.annee);
}

function nombreSouvenirs(n: number): string {
  if (n === 0) return 'en attente';
  return n === 1 ? '1 souvenir' : `${n} souvenirs`;
}

function nombreDeRavivages(n: number): string {
  if (n === 0) return 'Jamais ravivé';
  if (n === 1) return 'Ravivé une fois';
  return `Ravivé ${n} fois`;
}

function position(annee: number): number {
  return ((annee - ANNEE_DEBUT) / (ANNEE_FIN - ANNEE_DEBUT)) * 100;
}

const SALLE_INITIALE =
  SALLES.find((s) => SOUVENIRS.some((x) => x.salle === s.id))?.id ?? SALLES[0]?.id ?? '';

/** Les paramètres d'essai (`mesure`, `couper`) suivent la visite d'une adresse à l'autre. */
function adresse(params: URLSearchParams, cle: 'salle' | 'souvenir', valeur: string): string {
  const suite = new URLSearchParams();
  for (const garde of ['mesure', 'couper']) {
    const v = params.get(garde);
    if (v) suite.set(garde, v);
  }
  suite.set(cle, valeur);
  return `/?${suite.toString()}`;
}

/** Devant le musée : l'adresse ne désigne plus ni salle ni souvenir. */
function adresseDehors(params: URLSearchParams): string {
  const suite = new URLSearchParams();
  for (const garde of ['mesure', 'couper']) {
    const v = params.get(garde);
    if (v) suite.set(garde, v);
  }
  const texte = suite.toString();
  return texte ? `/?${texte}` : '/';
}

/** L'adresse désigne-t-elle l'intérieur du musée ? */
function designeInterieur(params: URLSearchParams): boolean {
  return params.has('salle') || params.has('souvenir');
}

export function VisiteSeuil({
  niveau,
  mouvementReduit,
  haut,
  compteur,
  onMesure,
  onPerte,
  onPlonge,
  onInteraction,
  annoncer,
}: Props) {
  const { memoire, maintenant, situation, raviver } = useMemoire();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const location = useLocation();

  const hote = useRef<HTMLDivElement>(null);
  const bulle = useRef<HTMLDivElement>(null);
  const anneau = useRef<HTMLDivElement>(null);
  const cartel = useRef<HTMLElement>(null);
  const rail = useRef<HTMLElement>(null);
  const tiroir = useRef<HTMLElement>(null);
  const boutonListe = useRef<HTMLButtonElement>(null);
  const boutons = useRef(new Map<string, HTMLButtonElement>());
  const scene = useRef<Scene | null>(null);

  const [prete, setPrete] = useState(false);
  /**
   * Le brouillard de l'arrivée : épais tant que le musée se charge, il se dissipe tout à fait
   * quand la Scène est prête, puis s'en va. Une seule fois : une Scène recréée (autre niveau
   * de rendu) n'y retourne pas.
   */
  const [brume, setBrume] = useState<'epaisse' | 'dissipee' | 'partie'>(() =>
    brumeLevee ? 'partie' : 'epaisse',
  );
  const [survol, setSurvol] = useState<string | null>(null);
  const [liste, setListe] = useState(false);
  const [eclat, setEclat] = useState(0);
  // Le rappel des commandes de marche reste jusqu'au premier pas du visiteur.
  const [aMarche, setAMarche] = useState(false);
  // Dehors, au premier pas, le cartouche d'accueil se replie en un bouton au bas de l'écran.
  const [enPromenade, setEnPromenade] = useState(false);
  const [tactile] = useState(
    () => typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches,
  );

  // ---------- L'état, lu dans l'adresse ----------

  const idSouvenir = params.get('souvenir');
  const souvenirOuvert = idSouvenir ? SOUVENIRS.find((s) => s.id === idSouvenir) : undefined;
  const ouvert = souvenirOuvert?.id ?? null;
  const idSalle = params.get('salle');
  const salle =
    souvenirOuvert?.salle ??
    (idSalle && SALLES.some((s) => s.id === idSalle) ? idSalle : SALLE_INITIALE);
  const depuisScene = Boolean((location.state as { scene?: boolean } | null)?.scene);
  const depuisSceneCourant = useRef(depuisScene);
  depuisSceneCourant.current = depuisScene;
  const paramsCourants = useRef(params);
  paramsCourants.current = params;

  const parts = useMemo(() => {
    const resultat: Record<string, number> = {};
    if (!memoire) return resultat;
    for (const s of SOUVENIRS) resultat[s.id] = situation(s)?.nettete ?? 0;
    return resultat;
  }, [memoire, situation]);
  const partsCourantes = useRef(parts);
  partsCourantes.current = parts;
  const salleCourante = useRef(salle);
  salleCourante.current = salle;
  const ouvertCourant = useRef(ouvert);
  ouvertCourant.current = ouvert;

  // Le souvenir le plus fragile, choisi une fois : il ne change pas sous le doigt.
  const [fragile, setFragile] = useState<Souvenir | null>(null);
  useEffect(() => {
    if (fragile || !memoire) return;
    const [premier] = plusMenaces(SOUVENIRS, memoire, maintenant(), 1);
    if (premier) setFragile(premier);
  }, [fragile, memoire, maintenant]);

  // ---------- Les gestes ----------

  const allerSalle = useCallback(
    (id: string) => {
      onInteraction();
      if (id === salleCourante.current && !ouvertCourant.current) {
        scene.current?.recadrer();
        return;
      }
      navigate(adresse(params, 'salle', id), { state: { scene: true } });
    },
    [navigate, params, onInteraction],
  );

  const decaler = useCallback(
    (sens: 1 | -1) => {
      const rang = SALLES.findIndex((s) => s.id === salleCourante.current);
      const suivante = SALLES[(rang + sens + SALLES.length) % SALLES.length];
      if (suivante) allerSalle(suivante.id);
    },
    [allerSalle],
  );

  const ouvrir = useCallback(
    (id: string) => {
      if (!SOUVENIRS.some((s) => s.id === id)) return;
      onInteraction();
      // La caméra part tout de suite : l'appui maintenu sur un trait enchaîne sur la pose.
      scene.current?.viser(id);
      if (id === ouvertCourant.current) return;
      if (window.innerWidth < LARGEUR_DEUX_CADRES) setListe(false);
      // En remplaçant un souvenir ouvert, l'entrée garde son origine : « Retour » ne doit
      // pas quitter la Scène quand ce souvenir venait d'un lien ou de la visite guidée.
      const remplace = ouvertCourant.current !== null;
      navigate(adresse(params, 'souvenir', id), {
        state: { scene: remplace ? depuisSceneCourant.current : true },
        replace: remplace,
      });
    },
    [navigate, params, onInteraction],
  );

  const fermer = useCallback(() => {
    const id = ouvertCourant.current;
    if (!id) return;
    const retour = cartel.current?.contains(document.activeElement);
    scene.current?.viser(null);
    if (depuisScene) navigate(-1);
    else {
      const s = SOUVENIRS.find((x) => x.id === id);
      navigate(adresse(params, 'salle', s?.salle ?? SALLE_INITIALE), { replace: true });
    }
    if (retour) requestAnimationFrame(() => rail.current?.querySelector('button')?.focus());
  }, [depuisScene, navigate, params]);

  const basculerListe = useCallback(
    (voulu?: boolean) => {
      onInteraction();
      setListe((l) => {
        const suivant = voulu ?? !l;
        if (suivant && ouvertCourant.current && window.innerWidth < LARGEUR_DEUX_CADRES) fermer();
        return suivant;
      });
    },
    [fermer, onInteraction],
  );

  // ---------- La visite guidée ----------

  const [guide, setGuide] = useState<EtatGuide>(() => {
    // La nouvelle Scène se rend avant que l'ancienne ne se démonte : `quittee` vaut encore null.
    const garde = guideGarde;
    if (!garde) return ARRETEE;
    const autreRendu = garde.niveau !== niveau || garde.reduit !== mouvementReduit;
    const recente = garde.quittee === null || performance.now() - garde.quittee < 1500;
    return autreRendu && recente ? garde.etat : ARRETEE;
  });
  useEffect(() => {
    guideGarde = { etat: guide, niveau, reduit: mouvementReduit, quittee: null };
    return () => {
      guideGarde = { etat: guide, niveau, reduit: mouvementReduit, quittee: performance.now() };
    };
  }, [guide, niveau, mouvementReduit]);
  const guideActif = guide.statut === 'en_cours' || guide.statut === 'en_pause';

  // ---------- Dehors ou dedans ----------

  // Un lien vers une salle ou un souvenir, ou une visite en cours, mène droit à l'intérieur.
  const interieur = designeInterieur(params);
  const [dedans, setDedans] = useState(() => dejaEntre || interieur || guideActif);
  const dedansCourant = useRef(dedans);
  dedansCourant.current = dedans;
  const boutonEntrer = useRef<HTMLButtonElement>(null);
  const boutonSortir = useRef<HTMLButtonElement>(null);
  /** Où mettre le focus quand le bouton qui l'avait disparaît. */
  const focusApres = useRef<'entrer' | 'sortir' | null>(null);

  /** Dedans, l'adresse désigne la salle : un rechargement ou un lien copié y ramène. */
  const marquerAdresse = useCallback(
    (remplacer: boolean) => {
      const p = paramsCourants.current;
      if (designeInterieur(p)) return;
      navigate(adresse(p, 'salle', salleCourante.current), { replace: remplacer });
    },
    [navigate],
  );

  /** Passe dedans côté interface ; `scene` dit s'il faut encore le demander à la Scène. */
  const devenirDedans = useCallback(
    (coupe: boolean | null, annonce = true) => {
      dejaEntre = true;
      dedansCourant.current = true;
      setDedans(true);
      if (coupe !== null) scene.current?.entrer(coupe);
      if (annonce) annoncer('Vous entrez dans le musée.', true);
      marquerAdresse(false);
    },
    [annoncer, marquerAdresse],
  );

  const entrer = useCallback(
    (coupe: boolean) => {
      if (dedansCourant.current) return;
      onInteraction();
      devenirDedans(coupe);
    },
    [onInteraction, devenirDedans],
  );
  const guideActifCourant = useRef(guideActif);
  guideActifCourant.current = guideActif;
  /** Quand la phase courante a commencé à courir : la pause garde le temps déjà passé. */
  const debutCourse = useRef(0);
  /** Relancé à la reprise : la Scène revient à l'étape, même si le visiteur s'en est écarté. */
  const [retour, setRetour] = useState(0);
  const guideCourant = useRef(guide);
  guideCourant.current = guide;
  /** La pause vient de l'onglet caché, pas du visiteur : elle se lève toute seule au retour. */
  const pauseAuto = useRef(false);

  // Le trajet avance tout seul, sauf en mouvement réduit : là, seul « Suivant » le fait avancer.
  // `avancer` ne franchit qu'une phase : une minuterie retardée ne fait sauter aucun cartel.
  useEffect(() => {
    if (guide.statut !== 'en_cours' || mouvementReduit) return;
    const depuis = performance.now();
    debutCourse.current = depuis;
    const minuterie = window.setTimeout(
      () => setGuide((g) => avancer(g, ETAPES, performance.now() - depuis)),
      restant(guide, ETAPES),
    );
    return () => window.clearTimeout(minuterie);
  }, [guide, mouvementReduit]);

  // La Scène suit le chemin de la visite, sauf en mouvement réduit, où elle va de cadrage
  // en cadrage, par l'adresse. La pause lui rend la main sans perdre la phase en cours.
  useEffect(() => {
    if (!prete) return;
    const actif = guide.statut === 'en_cours' || guide.statut === 'en_pause';
    if (!actif || mouvementReduit) {
      scene.current?.guider(null);
      return;
    }
    const etape = ETAPES[guide.rang];
    const precedente = ETAPES[guide.rang - 1];
    const guidage: Guidage = {
      phase: guide.phase,
      de: guide.phase === 'retour' ? (etape?.id ?? null) : (precedente?.id ?? null),
      vers: guide.phase === 'retour' ? null : (etape?.id ?? null),
      // En cours, le temps déjà passé compte aussi celui de la course actuelle : une Scène
      // recréée (autre niveau de rendu) reprend le chemin là où en est la visite.
      ecoule:
        guide.statut === 'en_cours'
          ? guide.ecoule + Math.max(0, performance.now() - debutCourse.current)
          : guide.ecoule,
      duree: dureePhase(ETAPES, guide.rang, guide.phase),
      enPause: guide.statut === 'en_pause',
    };
    scene.current?.guider(guidage);
  }, [guide, mouvementReduit, prete]);

  /** Met la visite en pause sur le souvenir en cours, et la caméra s'arrête où elle est. */
  const pauser = useCallback(() => {
    if (!guideActifCourant.current) return;
    scene.current?.figer(true);
    setGuide((g) =>
      g.statut === 'en_cours' && !mouvementReduit
        ? pause(retenir(g, ETAPES, performance.now() - debutCourse.current))
        : pause(g),
    );
  }, [mouvementReduit]);

  /** Le bouton « Pause », et toute action du visiteur dans la Scène. */
  const interrompre = useCallback(() => {
    pauseAuto.current = false;
    pauser();
  }, [pauser]);

  // Onglet caché : la visite attend sur le souvenir en cours, et repart au retour.
  useEffect(() => {
    const surVisibilite = () => {
      if (document.visibilityState === 'hidden') {
        if (guideCourant.current.statut !== 'en_cours') return;
        pauseAuto.current = true;
        pauser();
      } else if (pauseAuto.current) {
        pauseAuto.current = false;
        scene.current?.figer(false);
        setGuide(reprendre);
      }
    };
    document.addEventListener('visibilitychange', surVisibilite);
    return () => document.removeEventListener('visibilitychange', surVisibilite);
  }, [pauser]);
  const lancerGuide = () => {
    onInteraction();
    setListe(false);
    scene.current?.figer(false);
    if (mouvementReduit) {
      // Sans trajet animé : on entre d'une coupe, et la visite va de souvenir en souvenir.
      entrer(true);
      scene.current?.recadrer();
    } else if (!dedansCourant.current) {
      // La visite commence dehors : la Scène y reste et passera les portes d'elle-même ;
      // l'interface, elle, est déjà de la visite (l'adresse désigne la première salle).
      // La visite annonce elle-même l'arrivée devant le musée.
      devenirDedans(null, false);
    }
    setGuide(demarrer(ETAPES, mouvementReduit));
    setRetour((n) => n + 1);
  };

  const reprendreGuide = () => {
    pauseAuto.current = false;
    setListe(false);
    scene.current?.figer(false);
    setGuide(reprendre);
    setRetour((n) => n + 1);
  };

  const suivantGuide = () => {
    scene.current?.figer(false);
    setGuide((g) => suivant(g, ETAPES, mouvementReduit));
    setRetour((n) => n + 1);
  };

  const quitterGuide = () => {
    pauseAuto.current = false;
    scene.current?.figer(false);
    setGuide(quitter());
  };

  /** Le bouton « Entrer » : les portes s'ouvrent, ou coupe directe en mouvement réduit. */
  const entrerParLaPorte = () => {
    focusApres.current = 'sortir';
    entrer(false);
  };

  /**
   * Ressortir devant le musée : la visite et le souvenir ouvert se referment, et l'adresse
   * ne désigne plus l'intérieur. `parAdresse` : l'adresse a déjà changé (retour arrière).
   * `aPied` : le visiteur a passé les portes lui-même ; la Scène le laisse où il est.
   */
  const sortirDu = (parAdresse: boolean, aPied = false) => {
    if (!dedansCourant.current) return;
    if (guideCourant.current.statut !== 'arretee') quitterGuide();
    setListe(false);
    dejaEntre = false;
    dedansCourant.current = false;
    setDedans(false);
    setEnPromenade(false);
    scene.current?.viser(null);
    if (!aPied) scene.current?.sortir();
    annoncer('Vous êtes devant le musée. Le bouton « Entrer » vous ramène à l’intérieur.', true);
    if (!parAdresse) navigate(adresseDehors(paramsCourants.current));
  };
  const sortir = () => {
    onInteraction();
    focusApres.current = 'entrer';
    sortirDu(false);
  };

  // L'adresse commande l'entrée : un lien, un rechargement ou le retour arrière vers une
  // salle font entrer, même dans la salle déjà affichée ; revenir à l'adresse nue fait sortir.
  const suivreAdresse = useRef<(dedansVoulu: boolean, avant: boolean) => void>(() => {});
  suivreAdresse.current = (dedansVoulu, avant) => {
    if (dedansVoulu) entrer(true);
    else if (avant) sortirDu(true);
    // Entré avant cette adresse (une fiche, puis l'accueil) : l'adresse reprend la salle.
    else if (dedansCourant.current) marquerAdresse(true);
  };
  const interieurAvant = useRef(interieur);
  useEffect(() => {
    const avant = interieurAvant.current;
    interieurAvant.current = interieur;
    suivreAdresse.current(interieur, avant);
  }, [interieur]);

  // Le bouton qui avait le focus disparaît : le focus passe à son pendant.
  useEffect(() => {
    const voulu = focusApres.current;
    // « Sortir » n'existe que dedans, « Entrer » que dehors.
    if (!voulu || dedans !== (voulu === 'sortir')) return;
    focusApres.current = null;
    requestAnimationFrame(() => {
      // La Scène encore en chargement n'a pas de « Sortir » : le rail garde le focus.
      const bouton =
        (voulu === 'entrer' ? boutonEntrer.current : boutonSortir.current) ??
        rail.current?.querySelector('button');
      bouton?.focus({ preventScroll: true });
    });
  }, [dedans]);

  const etapeGuide = ETAPES[guide.rang];
  /** Le plan d'ouverture : on arrive dehors, puis on passe les portes. */
  const devantLeMusee =
    guideActif && guide.rang === 0 && guide.phase === 'trajet' && !mouvementReduit;
  let annonceGuide = '';
  if (guide.statut === 'finie') annonceGuide = 'Visite terminée.';
  else if (devantLeMusee) {
    annonceGuide = `Visite guidée : vous arrivez devant le musée, puis passez ses portes.${
      guide.statut === 'en_pause' ? ' En pause.' : ''
    }`;
  } else if (guideActif && etapeGuide) {
    const nomSalle = SALLES.find((s) => s.id === etapeGuide.salle)?.nom ?? '';
    annonceGuide = `Étape ${guide.rang + 1} sur ${ETAPES.length} : ${etapeGuide.titre}, ${etapeGuide.annee}. Salle ${nomSalle}.${
      guide.statut === 'en_pause' && !mouvementReduit ? ' En pause.' : ''
    }`;
  }

  // Quand le bouton qui avait le focus disparaît (lancement, fin, sortie), le focus passe à
  // la première commande encore là, au lieu de retomber sur la page.
  const panneauGuide = useRef<HTMLElement>(null);
  const focusDansGuide = useRef(false);
  useEffect(() => {
    const panneau = panneauGuide.current;
    if (!panneau || !focusDansGuide.current || !guide.statut) return;
    if (panneau.contains(document.activeElement)) return;
    panneau.querySelector('button')?.focus();
  }, [guide.statut]);

  // La visite commande l'adresse ; l'adresse commande la Scène, comme pour un clic.
  const vueGuide = vue(guide, ETAPES);
  const cleVue = vueGuide ? `${vueGuide.salle}/${vueGuide.souvenir ?? ''}` : '';
  useEffect(() => {
    // `retour` relance la synchronisation à la reprise, même si la vue n'a pas changé.
    if (!cleVue || retour < 0) return;
    const [salleVoulue = '', souvenirVoulu = ''] = cleVue.split('/');
    // Sans `state.scene` : « Retour à la salle » reste dans la Scène au lieu de reculer.
    if (souvenirVoulu) {
      if (souvenirVoulu !== ouvertCourant.current) {
        navigate(adresse(paramsCourants.current, 'souvenir', souvenirVoulu), { replace: true });
      }
    } else if (ouvertCourant.current || salleVoulue !== salleCourante.current) {
      navigate(adresse(paramsCourants.current, 'salle', salleVoulue), { replace: true });
    }
  }, [cleVue, retour, navigate]);

  /** Le cadre du cartel s'illumine, le compteur s'incrémente sous les yeux. */
  const celebrer = useCallback((id: string) => {
    scene.current?.onde(id);
    lancerOnde(id);
    setEclat((n) => n + 1);
  }, []);

  const raviverMaintenant = useCallback(
    async (id: string, depuisPose: boolean) => {
      const reponse = await raviver(id, 'visite3d');
      const resultat = reponse?.resultat;
      if (depuisPose) scene.current?.finPose(resultat === 'accepte' || resultat === 'repete');
      if (resultat === 'accepte') celebrer(id);
      const { texte, succes } = messageRavivage(reponse);
      annoncer(texte, succes);
    },
    [raviver, annoncer, celebrer],
  );

  // Les rappels changent à chaque rendu ; la scène, elle, n'est créée qu'une fois.
  const rappels = useRef<RappelsScene | null>(null);
  rappels.current = {
    survol: setSurvol,
    choisir: (id) => ouvrir(id),
    poseFinie: (id) => {
      void raviverMaintenant(id, true);
    },
    mesure: onMesure,
    perte: onPerte,
    fond: () => {
      onInteraction();
      if (liste) setListe(false);
      else if (ouvertCourant.current) fermer();
    },
    // La Scène est entrée d'elle-même (s'approcher, voyager dans le temps), ou le visiteur
    // est ressorti à pied par les portes.
    porte: (estDedans) => {
      if (estDedans && !dedansCourant.current) devenirDedans(null);
      else if (!estDedans && dedansCourant.current) sortirDu(false, true);
    },
    deplacement: () => {
      setAMarche(true);
      if (!dedansCourant.current) setEnPromenade(true);
      onInteraction();
      if (guideCourant.current.statut === 'en_cours') interrompre();
    },
    poseInterrompue: () =>
      annoncer(
        "Lâché trop tôt. Gardez l'appui jusqu'au bout du trait, ou faites un simple clic sur « Maintenir pour raviver ».",
        false,
      ),
  };

  // ---------- La scène, chargée à la demande ----------

  useEffect(() => {
    const element = hote.current;
    if (!element) return;
    let annule = false;
    let instance: Scene | null = null;
    import('./edifice.ts')
      .then(({ creerScene }) => {
        if (annule) return;
        const r = () => rappels.current as RappelsScene;
        instance = creerScene({
          hote: element,
          niveau,
          souvenirs: SOUVENIRS,
          salles: SALLES,
          parts: partsCourantes.current,
          mouvementReduit,
          salle: salleCourante.current,
          elements: { bulle: bulle.current, compteur: compteur.current, anneau: anneau.current },
          rappels: {
            survol: (id) => r().survol(id),
            choisir: (id) => r().choisir(id),
            poseFinie: (id) => r().poseFinie(id),
            mesure: (images) => r().mesure(images),
            perte: () => r().perte(),
            fond: () => r().fond(),
            poseInterrompue: () => r().poseInterrompue(),
            porte: (estDedans) => r().porte(estDedans),
            deplacement: () => r().deplacement?.(),
          },
          dehors: !dedansCourant.current,
        });
        scene.current = instance;
        // Les shaders se compilent avant que la scène ne se montre : pas de saccade à l'arrivée.
        return instance.preparer().then(() => {
          if (!annule) setPrete(true);
        });
      })
      .catch((erreur: unknown) => {
        if (annule) return;
        console.error('[scène] repli vers les pages :', erreur);
        rappels.current?.perte();
      });
    return () => {
      annule = true;
      instance?.detruire();
      scene.current = null;
      setPrete(false);
    };
  }, [niveau, mouvementReduit, compteur]);

  useEffect(() => () => onPlonge(false), [onPlonge]);

  // Prête, le brouillard se lève ; trop longue à venir, il se lève quand même.
  useEffect(() => {
    if (brume !== 'epaisse') return;
    const lever = () => {
      brumeLevee = true;
      setBrume('dissipee');
    };
    if (prete) {
      lever();
      return;
    }
    const garde = window.setTimeout(lever, BRUME_MAX);
    return () => window.clearTimeout(garde);
  }, [prete, brume]);
  useEffect(() => {
    if (brume !== 'dissipee') return;
    const fin = window.setTimeout(
      () => setBrume('partie'),
      mouvementReduit ? BRUME_DISSIPATION_REDUITE : BRUME_DISSIPATION,
    );
    return () => window.clearTimeout(fin);
  }, [brume, mouvementReduit]);

  // L'adresse commande la scène.
  useEffect(() => {
    if (prete) scene.current?.salle(salle);
  }, [salle, prete]);
  useEffect(() => {
    onPlonge(ouvert !== null);
    if (!prete) return;
    scene.current?.viser(ouvert);
    // Pendant la visite guidée, le focus reste sur ses commandes : pas de saut à chaque étape.
    if (ouvert && !guideActifCourant.current) {
      requestAnimationFrame(() => cartel.current?.focus({ preventScroll: true }));
    }
  }, [ouvert, prete, onPlonge]);

  useEffect(() => {
    if (prete) scene.current?.parts(parts);
  }, [parts, prete]);

  // Le musée se pose entre ce qui est en haut (barre, phrase d'accueil) et le rail du bas.
  useEffect(() => {
    if (!prete) return;
    const mesurer = () => {
      const dessus =
        haut?.current?.getBoundingClientRect().bottom ??
        document.querySelector('.barre')?.getBoundingClientRect().bottom ??
        0;
      const cadreRail = rail.current?.getBoundingClientRect();
      // Dehors, le musée se pose au-dessus du cartouche « Entrer » : la porte reste visible.
      const cartouche = dedans
        ? undefined
        : document.querySelector('.seuil-entree')?.getBoundingClientRect();
      const dessous = cartouche?.top ?? cadreRail?.top ?? window.innerHeight;
      // La pastille et le tiroir se posent juste au-dessus du rail, quelle que soit sa hauteur.
      if (cadreRail) {
        document.documentElement.style.setProperty('--rail-h', `${Math.round(cadreRail.height)}px`);
      }
      // Les commandes de la visite guidée se posent juste sous ce qui est en haut.
      document.documentElement.style.setProperty('--haut-scene', `${Math.round(dessus)}px`);
      scene.current?.zone(dessus + 8, dessous - 10);
    };
    mesurer();
    const observateur =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => mesurer());
    if (observateur && rail.current) observateur.observe(rail.current);
    // Le cartouche « Entrer » se replie au premier pas dehors : le musée reprend la place.
    const cartouche = document.querySelector('.seuil-entree');
    if (observateur && cartouche) observateur.observe(cartouche);
    window.addEventListener('resize', mesurer);
    return () => {
      observateur?.disconnect();
      window.removeEventListener('resize', mesurer);
    };
  }, [prete, haut, dedans]);

  // Le tiroir : le focus y entre à l'ouverture et revient au bouton à la fermeture.
  const tiroirOuvert = useRef(false);
  useEffect(() => {
    if (liste) {
      tiroirOuvert.current = true;
      requestAnimationFrame(() => tiroir.current?.querySelector('button')?.focus());
    } else if (tiroirOuvert.current) {
      tiroirOuvert.current = false;
      if (
        tiroir.current?.contains(document.activeElement) ||
        document.activeElement === document.body
      )
        boutonListe.current?.focus();
    }
  }, [liste]);

  // Le clavier, en équivalent : Échap ferme, Page précédente et Page suivante changent de salle,
  // Espace maintenue ravive. Les flèches, elles, servent à marcher et à tourner dans la scène.
  useEffect(() => {
    const surTouche = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && e.type === 'keydown') {
        if (liste || ouvert) interrompre();
        if (liste) {
          e.preventDefault();
          setListe(false);
        } else if (ouvert) {
          e.preventDefault();
          fermer();
        }
        return;
      }
      const cible = e.target instanceof Element ? e.target : null;
      if ((e.key === 'PageUp' || e.key === 'PageDown') && e.type === 'keydown') {
        if (cible?.closest('input, select, textarea, .tiroir, .cartel-scene, .temps')) return;
        e.preventDefault();
        interrompre();
        decaler(e.key === 'PageDown' ? 1 : -1);
        return;
      }
      if (e.key !== ' ' || !ouvert) return;
      if (cible?.closest(INTERACTIFS)) return;
      e.preventDefault();
      interrompre();
      if (e.type === 'keydown' && !e.repeat) scene.current?.poser(true);
      if (e.type === 'keyup' && (scene.current?.poser(false) ?? -1) >= APPUI_INTERROMPU) {
        rappels.current?.poseInterrompue();
      }
    };
    window.addEventListener('keydown', surTouche);
    window.addEventListener('keyup', surTouche);
    return () => {
      window.removeEventListener('keydown', surTouche);
      window.removeEventListener('keyup', surTouche);
    };
  }, [ouvert, liste, fermer, decaler, interrompre]);

  // ---------- La ligne du temps : un point par souvenir, et un glissé pour voyager ----------

  const piste = useRef<HTMLDivElement>(null);
  const [largeurPiste, setLargeurPiste] = useState(0);
  useEffect(() => {
    const el = piste.current;
    if (!el) return;
    const mesurer = () => setLargeurPiste(el.clientWidth);
    mesurer();
    const observateur =
      typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(() => mesurer());
    observateur?.observe(el);
    window.addEventListener('resize', mesurer);
    return () => {
      observateur?.disconnect();
      window.removeEventListener('resize', mesurer);
    };
  }, []);

  const glisse = useRef<{ id: number } | null>(null);
  const voyagerAuPointeur = (e: PointerEventReact<HTMLElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const f = Math.min(1, Math.max(0, (e.clientX - rect.left) / Math.max(1, rect.width)));
    scene.current?.allerA(ANNEE_DEBUT + f * (ANNEE_FIN - ANNEE_DEBUT));
  };

  // ---------- Le bouton « Maintenir pour raviver » ----------

  const appui = useRef(0);
  const commencerPose = () => {
    if (!ouvert) return;
    appui.current = performance.now();
    scene.current?.poser(true);
  };
  const finirPose = () => {
    if (!appui.current || !ouvert) return;
    const duree = performance.now() - appui.current;
    appui.current = 0;
    const interrompue = (scene.current?.poser(false) ?? -1) >= 0;
    // Un simple clic (moins de 0,28 s) reste valable : le ravivage part tout de suite.
    // Au-delà, c'est un appui : lâché avant la fin, il ne ravive pas, et on le dit.
    if (duree < APPUI_INTERROMPU) void raviverMaintenant(ouvert, false);
    else if (interrompue) rappels.current?.poseInterrompue();
  };

  const surToucheListe = (e: KeyboardEventReact<HTMLElement>) => {
    if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
    const tous = [...e.currentTarget.querySelectorAll<HTMLButtonElement>('.tiroir__corps button')];
    const i = tous.indexOf(document.activeElement as HTMLButtonElement);
    const suivant = tous[i + (e.key === 'ArrowDown' ? 1 : -1)];
    if (suivant) {
      e.preventDefault();
      suivant.focus();
    }
  };

  const situationOuverte = souvenirOuvert ? situation(souvenirOuvert) : null;
  const souvenirSurvole = survol ? SOUVENIRS.find((s) => s.id === survol) : undefined;
  const salleAffichee = SALLES.find((s) => s.id === salle);
  const souvenirsSalle = parSalle(salle);
  // Deux souvenirs de la même année ne se recouvrent pas : chacun garde 44 px cliquables.
  const placesPoints =
    largeurPiste > 0
      ? espacerPoints(
          souvenirsSalle.map((s) => (position(s.annee) / 100) * largeurPiste),
          largeurPiste,
        )
      : null;

  return (
    <>
      <div
        className={`scene${prete ? ' scene--prete' : ''}${ouvert ? ' scene--plonge' : ''}`}
        aria-hidden="true"
        onPointerDown={() => {
          onInteraction();
          interrompre();
        }}
        onWheel={interrompre}
      >
        <div ref={hote} className="scene__hote" />
        <div ref={bulle} className="scene__bulle cadre">
          {souvenirSurvole && (
            <>
              <span className="scene__bulle-ligne">
                <span className="scene__bulle-titre">{souvenirSurvole.titre}</span>
                <span
                  className={`scene__bulle-annee scene__bulle-annee--${natureDe(souvenirSurvole)}`}
                >
                  {souvenirSurvole.annee}
                </span>
              </span>
              <span className="scene__bulle-invite">
                Cliquer pour s'approcher, ou garder l'appui pour raviver
              </span>
            </>
          )}
        </div>
        <div ref={anneau} className="anneau" />
        {prete && dedans && !aMarche && !ouvert && !guideActif && (
          <p className="scene__consigne cadre">
            {tactile
              ? 'Glisser pour regarder autour · toucher le sol pour y aller'
              : '↑ ↓ avancer · ← → tourner · glisser pour regarder · clic sur le sol pour y aller'}
          </p>
        )}
      </div>

      {/* Dehors : le musée, ses baies et ses portes ; un bouton pour entrer. */}
      {!dedans && (
        <section
          className={`seuil-entree cadre${enPromenade ? ' seuil-entree--replie' : ''}`}
          aria-labelledby="seuil-entree-titre"
        >
          <h2 id="seuil-entree-titre" className="seuil-entree__titre">
            Le musée Rémanence
          </h2>
          <p className="seuil-entree__texte">
            {SOUVENIRS.length} souvenirs vous attendent derrière les portes.
          </p>
          <button
            ref={boutonEntrer}
            type="button"
            className="seuil-entree__bouton"
            onClick={entrerParLaPorte}
          >
            {enPromenade ? 'Entrer dans le musée' : 'Entrer'}
          </button>
        </section>
      )}

      {/* Le rail : salle, puis temps, puis souvenir. */}
      <nav
        ref={rail}
        // Dehors, et pendant l'arrivée de la visite guidée, les salles et le temps n'ont pas
        // encore de sens : le rail s'efface et laisse voir le parvis et la façade.
        className={`rail cadre${ouvert || !dedans || devantLeMusee ? ' rail--discret' : ''}`}
        aria-label="Salles et temps de la scène"
        onPointerDownCapture={interrompre}
        onClickCapture={interrompre}
      >
        <div className="rail__haut">
          <button
            ref={boutonListe}
            type="button"
            className="rail__bouton rail__liste"
            aria-expanded={liste}
            aria-controls="tiroir-souvenirs"
            onClick={() => basculerListe()}
          >
            <span aria-hidden="true">☰</span> Liste
          </button>
          <div className="rail__salle">
            <button
              type="button"
              className="rail__fleche"
              aria-label="Salle précédente"
              title="Salle précédente"
              onClick={() => decaler(-1)}
            >
              <span aria-hidden="true">‹</span>
            </button>
            <p className="rail__nom" aria-live="polite">
              <span className="rail__titre">{salleAffichee?.nom}</span>
              <span className="rail__compte">{nombreSouvenirs(souvenirsSalle.length)}</span>
            </p>
            <button
              type="button"
              className="rail__fleche"
              aria-label="Salle suivante"
              title="Salle suivante"
              onClick={() => decaler(1)}
            >
              <span aria-hidden="true">›</span>
            </button>
          </div>
          <div className="rail__vue">
            <button
              type="button"
              className="rail__bouton rail__carre"
              aria-label="S'approcher"
              title="S'approcher"
              onClick={() => {
                onInteraction();
                scene.current?.zoomer(-0.18);
              }}
            >
              <span aria-hidden="true">+</span>
            </button>
            <button
              type="button"
              className="rail__bouton rail__carre"
              aria-label="Reculer"
              title="Reculer"
              onClick={() => {
                onInteraction();
                scene.current?.zoomer(0.18);
              }}
            >
              <span aria-hidden="true">−</span>
            </button>
            <button
              type="button"
              className="rail__bouton"
              onClick={() => {
                onInteraction();
                // Toujours un cadrage propre : le souvenir approché se referme aussi.
                if (ouvertCourant.current) fermer();
                scene.current?.recadrer();
              }}
            >
              Vue d'ensemble
            </button>
          </div>
        </div>

        <div
          className="temps"
          onPointerDown={(e) => {
            if ((e.target as Element).closest('button')) return;
            onInteraction();
            glisse.current = { id: e.pointerId };
            e.currentTarget.setPointerCapture(e.pointerId);
            voyagerAuPointeur(e);
          }}
          onPointerMove={(e) => {
            if (glisse.current?.id === e.pointerId) voyagerAuPointeur(e);
          }}
          onPointerUp={() => {
            glisse.current = null;
          }}
          onPointerCancel={() => {
            glisse.current = null;
          }}
        >
          <span className="temps__borne" aria-hidden="true">
            {ANNEE_DEBUT}
          </span>
          <div ref={piste} className="temps__piste">
            <span className="temps__ligne" aria-hidden="true" />
            <ul
              className="temps__points"
              aria-label={`Souvenirs de la salle ${salleAffichee?.nom ?? ''}`}
            >
              {souvenirsSalle.map((s, i) => {
                const part = situation(s)?.nettete ?? 1;
                const x = placesPoints?.[i];
                return (
                  <li
                    key={s.id}
                    style={{ left: x === undefined ? `${position(s.annee)}%` : `${x}px` }}
                  >
                    <button
                      type="button"
                      className={`temps__point temps__point--${s.annee < BASCULE ? 'hier' : 'demain'}`}
                      style={{ opacity: 0.35 + 0.65 * part }}
                      aria-pressed={ouvert === s.id}
                      onClick={() => ouvrir(s.id)}
                    >
                      <span className="visuellement-cache">
                        {s.titre}, {s.annee}
                      </span>
                      <span className="temps__info" aria-hidden="true">
                        {s.titre} · {s.annee}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>
          <span className="temps__borne" aria-hidden="true">
            {ANNEE_FIN}
          </span>
        </div>
      </nav>

      {fragile && dedans && !ouvert && !liste && !guideActif && (
        <button type="button" className="pastille cadre" onClick={() => ouvrir(fragile.id)}>
          <span className="pastille__lueur" aria-hidden="true" />
          <span>
            <span className="pastille__surtitre">Le plus fragile</span>
            <span className="pastille__titre">{fragile.titre}</span>
          </span>
        </button>
      )}

      {prete && (
        <section
          ref={panneauGuide}
          className="cadre"
          style={STYLE_GUIDE}
          aria-label="Visite guidée"
          onFocus={() => {
            focusDansGuide.current = true;
          }}
          onBlur={(e) => {
            if (!e.currentTarget.contains(e.relatedTarget as Node | null)) {
              focusDansGuide.current = false;
            }
          }}
        >
          {/* Toujours présente, pour que chaque étape soit annoncée : titre et année compris. */}
          <p className="visuellement-cache" aria-live="polite">
            {annonceGuide}
          </p>
          {guide.statut === 'arretee' ? (
            <div style={STYLE_GUIDE_BOUTONS}>
              <button type="button" className="rail__bouton" onClick={lancerGuide}>
                <span aria-hidden="true">▶</span> Visite guidée
              </button>
              {dedans && (
                <button ref={boutonSortir} type="button" className="rail__bouton" onClick={sortir}>
                  <span aria-hidden="true">↩</span> Sortir du musée
                </button>
              )}
            </div>
          ) : (
            <>
              <p style={STYLE_GUIDE_TEXTE}>
                {guide.statut === 'finie'
                  ? 'Visite terminée, de 2006 à 2046.'
                  : devantLeMusee
                    ? `Visite guidée · l’arrivée au musée${guide.statut === 'en_pause' ? ' · en pause' : ''}`
                    : `Visite guidée · ${guide.rang + 1} sur ${ETAPES.length} · ${
                        SALLES.find((s) => s.id === ETAPES[guide.rang]?.salle)?.nom ?? ''
                      }${guide.statut === 'en_pause' && !mouvementReduit ? ' · en pause' : ''}`}
              </p>
              <div style={STYLE_GUIDE_BOUTONS}>
                {guide.statut === 'finie' && (
                  <button type="button" className="rail__bouton" onClick={lancerGuide}>
                    <span aria-hidden="true">↺</span> Recommencer
                  </button>
                )}
                {guide.statut !== 'finie' && !mouvementReduit && (
                  <button
                    type="button"
                    className="rail__bouton"
                    onClick={guide.statut === 'en_cours' ? interrompre : reprendreGuide}
                  >
                    {guide.statut === 'en_cours' ? (
                      <>
                        <span aria-hidden="true">❚❚</span> Pause
                      </>
                    ) : (
                      <>
                        <span aria-hidden="true">▶</span> Reprendre
                      </>
                    )}
                  </button>
                )}
                {guide.statut !== 'finie' && (
                  <button type="button" className="rail__bouton" onClick={suivantGuide}>
                    Suivant <span aria-hidden="true">›</span>
                  </button>
                )}
                <button type="button" className="rail__bouton" onClick={quitterGuide}>
                  <span aria-hidden="true">×</span>{' '}
                  {guide.statut === 'finie' ? 'Fermer' : 'Quitter'}
                </button>
                {/* Sortir reste là pendant la visite : il l'arrête et ramène devant le musée. */}
                {dedans && (
                  <button
                    ref={boutonSortir}
                    type="button"
                    className="rail__bouton"
                    onClick={sortir}
                  >
                    <span aria-hidden="true">↩</span> Sortir du musée
                  </button>
                )}
              </div>
            </>
          )}
        </section>
      )}

      {liste && (
        <aside
          ref={tiroir}
          id="tiroir-souvenirs"
          className="tiroir cadre"
          aria-label="Liste des souvenirs"
          onKeyDown={surToucheListe}
          onPointerDownCapture={interrompre}
          onClickCapture={interrompre}
        >
          <div className="tiroir__tete">
            <h2 className="tiroir__titre">Les souvenirs</h2>
            <button
              type="button"
              className="croix"
              aria-label="Fermer la liste"
              onClick={() => basculerListe(false)}
            >
              <span aria-hidden="true">×</span>
            </button>
          </div>
          <ul className="tiroir__corps">
            {SALLES.map((s) => (
              <li key={s.id}>
                <button
                  type="button"
                  className="tiroir__salle"
                  aria-current={s.id === salle ? 'true' : undefined}
                  onClick={() => allerSalle(s.id)}
                >
                  {s.nom}
                  <span className="tiroir__compte">
                    {' '}
                    · {nombreSouvenirs(parSalle(s.id).length)}
                  </span>
                </button>
                <ul>
                  {parSalle(s.id).map((x) => (
                    <li key={x.id}>
                      <button
                        type="button"
                        className="tiroir__souvenir"
                        aria-pressed={ouvert === x.id}
                        ref={(el) => {
                          if (el) boutons.current.set(x.id, el);
                          else boutons.current.delete(x.id);
                        }}
                        onClick={() => ouvrir(x.id)}
                      >
                        <span className="tiroir__annee">{x.annee}</span> {x.titre}
                      </button>
                    </li>
                  ))}
                </ul>
              </li>
            ))}
          </ul>
        </aside>
      )}

      {souvenirOuvert && (
        <aside
          key={souvenirOuvert.id}
          ref={cartel}
          className={`cartel-scene cadre cartel-scene--${natureDe(souvenirOuvert)}`}
          data-eclat={eclat || undefined}
          tabIndex={-1}
          aria-labelledby="cartel-scene-titre"
          onPointerDownCapture={interrompre}
          onClickCapture={interrompre}
        >
          {eclat > 0 && <span key={eclat} className="cartel-scene__eclat" aria-hidden="true" />}
          <button
            type="button"
            className="croix cartel-scene__croix"
            aria-label="Fermer le cartel et revenir à la salle"
            onClick={fermer}
          >
            <span aria-hidden="true">×</span>
          </button>
          <p className="releve cartel-scene__releve">
            <span>{souvenirOuvert.annee}</span>
            <Mention souvenir={souvenirOuvert} />
            <Etat etat={situationOuverte?.etat ?? null} />
          </p>
          <h2 id="cartel-scene-titre" className="cartel-scene__titre">
            {souvenirOuvert.titre}
          </h2>
          <p className="cartel cartel-scene__texte">{souvenirOuvert.cartel}</p>
          {situationOuverte && (
            <p className="cartel-scene__compte">
              <span key={situationOuverte.ravivages} className="cartel-scene__nombre">
                {nombreDeRavivages(situationOuverte.ravivages)}
              </span>{' '}
              depuis l'ouverture du musée.
            </p>
          )}
          <button
            type="button"
            className="maintenir"
            onPointerDown={(e) => {
              if (e.button !== 0) return;
              e.currentTarget.setPointerCapture(e.pointerId);
              commencerPose();
            }}
            onPointerUp={finirPose}
            onPointerCancel={finirPose}
            onContextMenu={(e) => e.preventDefault()}
            onKeyDown={(e) => {
              if (e.key !== ' ' && e.key !== 'Enter') return;
              e.preventDefault();
              e.stopPropagation();
              if (!e.repeat) commencerPose();
            }}
            onKeyUp={(e) => {
              if (e.key !== ' ' && e.key !== 'Enter') return;
              e.preventDefault();
              e.stopPropagation();
              finirPose();
            }}
          >
            <span className="maintenir__jauge" aria-hidden="true" />
            <span className="maintenir__texte">
              Maintenir pour raviver
              <span className="maintenir__aide">ou un simple clic</span>
            </span>
          </button>
          <div className="cartel-scene__actions">
            <button type="button" className="cartel-scene__fermer" onClick={fermer}>
              <span aria-hidden="true">‹</span> Retour à la salle
            </button>
            <LienNoir
              to={`/souvenirs/${souvenirOuvert.id}`}
              souvenir={souvenirOuvert}
              partTrait={situationOuverte?.nettete ?? null}
              className="cartel-scene__fiche"
            >
              Lire la fiche
            </LienNoir>
          </div>
        </aside>
      )}

      {/* L'arrivée : un brouillard pendant le chargement, qui se dissipe sur le musée. */}
      {brume !== 'partie' && (
        <div
          className={`brume${brume === 'dissipee' ? ' brume--dissipee' : ''}`}
          aria-hidden="true"
        >
          <div className="brume__nappe brume__nappe--1" />
          <div className="brume__nappe brume__nappe--2" />
          <div className="brume__nappe brume__nappe--3" />
          <p className="brume__nom">Rémanence</p>
          <p className="brume__texte">Les souvenirs remontent à la surface…</p>
        </div>
      )}
    </>
  );
}
