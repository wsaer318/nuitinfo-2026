import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  type Memoire,
  type Provenance,
  type ReponseRavivage,
  type Situation,
  type Souvenir,
  situationDe,
} from '../core/index.ts';

const CLE_SESSION = 'remanence.session';
const CLE_RAVIVES = 'remanence.ravives';
const PERIODE = 30_000;

/** `sessionStorage` peut être refusé (navigation privée, réglages) : on s'en passe alors. */
function lireStockage(cle: string): string | null {
  try {
    return sessionStorage.getItem(cle);
  } catch {
    return null;
  }
}

function ecrireStockage(cle: string, valeur: string): void {
  try {
    sessionStorage.setItem(cle, valeur);
  } catch {
    // Rien à faire : la valeur vit le temps de la page.
  }
}

let sessionCourante: string | null = null;

/** Identifiant aléatoire, propre à l'onglet, qui ne dit rien de la personne. */
function identifiantSession(): string {
  if (sessionCourante) return sessionCourante;
  const existant = lireStockage(CLE_SESSION);
  if (existant) {
    sessionCourante = existant;
    return existant;
  }
  const nouveau =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID()
      : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2)}`;
  ecrireStockage(CLE_SESSION, nouveau);
  sessionCourante = nouveau;
  return nouveau;
}

function lireRavives(): string[] {
  try {
    const brut = JSON.parse(lireStockage(CLE_RAVIVES) ?? '[]') as unknown;
    return Array.isArray(brut) ? brut.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

export interface ContexteMemoire {
  /** La mémoire commune, ou `null` tant qu'elle n'a pas été lue. */
  memoire: Memoire | null;
  /** Vrai si la dernière lecture a échoué. */
  indisponible: boolean;
  /** L'heure du serveur, estimée depuis l'horloge du navigateur. */
  maintenant: () => number;
  /** Où en est un souvenir, ou `null` si la mémoire est inconnue. */
  situation: (souvenir: Souvenir) => Situation | null;
  /**
   * Ravive un souvenir. `null` si le musée n'a pas répondu. La provenance dit
   * d'où vient le geste : les pages par défaut, `visite3d` depuis la scène.
   */
  raviver: (id: string, provenance?: Provenance) => Promise<ReponseRavivage | null>;
  /** Les souvenirs ravivés par ce visiteur, dans l'ordre. */
  ravives: readonly string[];
}

const Contexte = createContext<ContexteMemoire | null>(null);

export function FournisseurMemoire({ children }: { children: ReactNode }) {
  const [memoire, setMemoire] = useState<Memoire | null>(null);
  const [indisponible, setIndisponible] = useState(false);
  const [ravives, setRavives] = useState<string[]>(lireRavives);
  // Heure du serveur moins heure du navigateur, au moment de la dernière lecture.
  const decalage = useRef(0);

  const maintenant = useCallback(() => Date.now() + decalage.current, []);

  const lire = useCallback(async (signal?: AbortSignal) => {
    try {
      const reponse = await fetch('/api/memoire', {
        headers: { Accept: 'application/json' },
        cache: 'no-store',
        signal,
      });
      if (!reponse.ok) throw new Error(`statut ${reponse.status}`);
      const recue = (await reponse.json()) as Memoire;
      decalage.current = recue.maintenant - Date.now();
      setMemoire(recue);
      setIndisponible(false);
    } catch {
      if (signal?.aborted) return;
      setIndisponible(true);
    }
  }, []);

  useEffect(() => {
    const controleur = new AbortController();
    void lire(controleur.signal);
    const minuterie = window.setInterval(() => {
      if (document.visibilityState === 'visible') void lire();
    }, PERIODE);
    const auRetour = () => {
      if (document.visibilityState === 'visible') void lire();
    };
    document.addEventListener('visibilitychange', auRetour);
    return () => {
      controleur.abort();
      window.clearInterval(minuterie);
      document.removeEventListener('visibilitychange', auRetour);
    };
  }, [lire]);

  const raviver = useCallback(
    async (id: string, provenance: Provenance = 'pages'): Promise<ReponseRavivage | null> => {
      let reponse: Response;
      try {
        reponse = await fetch(`/api/souvenirs/${encodeURIComponent(id)}/raviver`, {
          method: 'POST',
          headers: {
            Accept: 'application/json',
            'Content-Type': 'application/json',
            'X-Session': identifiantSession(),
          },
          body: JSON.stringify({ provenance }),
        });
      } catch {
        return null;
      }
      if (reponse.status === 429) return { resultat: 'sature' };
      if (reponse.status === 404) return { resultat: 'inconnu' };
      if (!reponse.ok) return null;

      let corps: ReponseRavivage;
      try {
        corps = (await reponse.json()) as ReponseRavivage;
      } catch {
        return null;
      }

      const etat = corps.etat;
      if (corps.resultat === 'accepte' || etat) {
        // La mémoire locale suit tout de suite, sans attendre la prochaine lecture.
        const instant = maintenant();
        setMemoire((m) => {
          if (!m) return m;
          const avant = m.souvenirs[id];
          const ravivages =
            etat?.ravivages ?? (avant?.ravivages ?? 0) + (corps.resultat === 'accepte' ? 1 : 0);
          const dernierRavivage =
            etat?.dernierRavivage ??
            (corps.resultat === 'accepte' ? instant : (avant?.dernierRavivage ?? null));
          return { ...m, souvenirs: { ...m.souvenirs, [id]: { ravivages, dernierRavivage } } };
        });
      }
      if (corps.resultat === 'accepte') {
        setRavives((liste) => {
          if (liste.includes(id)) return liste;
          const suite = [...liste, id];
          ecrireStockage(CLE_RAVIVES, JSON.stringify(suite));
          return suite;
        });
      }
      return corps;
    },
    [maintenant],
  );

  const valeur = useMemo<ContexteMemoire>(
    () => ({
      memoire,
      indisponible,
      maintenant,
      situation: (souvenir) => (memoire ? situationDe(souvenir, memoire, maintenant()) : null),
      raviver,
      ravives,
    }),
    [memoire, indisponible, maintenant, raviver, ravives],
  );

  return <Contexte.Provider value={valeur}>{children}</Contexte.Provider>;
}

export function useMemoire(): ContexteMemoire {
  const valeur = useContext(Contexte);
  if (!valeur) throw new Error('useMemoire doit être appelé sous <FournisseurMemoire>');
  return valeur;
}
