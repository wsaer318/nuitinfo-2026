import {
  createContext,
  type MouseEvent,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import { flushSync } from 'react-dom';
import { Link, type LinkProps, useLocation, useNavigate } from 'react-router';
import type { Souvenir } from '../core/index.ts';
import { Trait } from './composants/Trait.tsx';

/**
 * Passer d'une page à l'autre sans coupure sèche.
 *
 * - `LienVue` : d'une salle à une fiche, le trait du souvenir voyage jusqu'à sa
 *   nouvelle place (View Transitions API). Sans elle, le lien est ordinaire et
 *   la page arrive par un fondu court (`.apparition` dans le CSS).
 * - `LienNoir` : de la scène à une fiche, et retour. On passe par le noir ;
 *   l'image rémanente du trait s'y attarde une demi-seconde.
 *
 * Tout cède devant `prefers-reduced-motion`, et rien ne dure plus de 600 ms.
 */

const ENTREE_NOIR = 150;
const SORTIE_NOIR = 450;

export function mouvementReduit(): boolean {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  } catch {
    return false;
  }
}

/** Un clic gauche sans touche de modification : les autres ouvrent un onglet, on les laisse faire. */
function clicSimple(e: MouseEvent<HTMLAnchorElement>): boolean {
  return (
    !e.defaultPrevented &&
    e.button === 0 &&
    !e.metaKey &&
    !e.ctrlKey &&
    !e.shiftKey &&
    !e.altKey &&
    (!e.currentTarget.target || e.currentTarget.target === '_self')
  );
}

type DocumentAvecTransition = Document & {
  startViewTransition?: (miseAJour: () => void) => unknown;
};

type PropsLien = Omit<LinkProps, 'to'> & { to: string };

export function LienVue({ to, onClick, ...reste }: PropsLien) {
  const navigate = useNavigate();
  const { pathname } = useLocation();
  return (
    <Link
      to={to}
      {...reste}
      onClick={(e) => {
        onClick?.(e);
        if (!clicSimple(e) || to === pathname) return;
        const doc = document as DocumentAvecTransition;
        if (typeof doc.startViewTransition !== 'function' || mouvementReduit()) return;
        e.preventDefault();
        try {
          doc.startViewTransition(() => {
            flushSync(() => navigate(to));
          });
        } catch {
          navigate(to);
        }
      }}
    />
  );
}

interface Voile {
  cle: number;
  souvenir: Souvenir | null;
  part: number;
  phase: 'entree' | 'sortie';
}

type Traverser = (
  to: string,
  souvenir?: Souvenir | null,
  part?: number | null,
  etat?: unknown,
) => void;

const ContexteRideau = createContext<Traverser | null>(null);

export function FournisseurRideau({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  const [voile, setVoile] = useState<Voile | null>(null);
  const minuteries = useRef<number[]>([]);

  useEffect(
    () => () => {
      for (const m of minuteries.current) window.clearTimeout(m);
    },
    [],
  );

  const traverser = useCallback<Traverser>(
    (to, souvenir = null, part = null, etat = undefined) => {
      if (mouvementReduit()) {
        navigate(to, { state: etat });
        return;
      }
      for (const m of minuteries.current) window.clearTimeout(m);
      const cle = Date.now();
      setVoile({ cle, souvenir, part: part ?? 1, phase: 'entree' });
      minuteries.current = [
        window.setTimeout(() => {
          navigate(to, { state: etat });
          setVoile((v) => (v && v.cle === cle ? { ...v, phase: 'sortie' } : v));
        }, ENTREE_NOIR),
        window.setTimeout(() => {
          setVoile((v) => (v && v.cle === cle ? null : v));
        }, ENTREE_NOIR + SORTIE_NOIR),
      ];
    },
    [navigate],
  );

  return (
    <ContexteRideau.Provider value={traverser}>
      {children}
      {voile && (
        <div className={`rideau rideau--${voile.phase}`} aria-hidden="true">
          {voile.souvenir && (
            <div className="rideau__trait">
              <Trait souvenir={voile.souvenir} part={voile.part} taille="grand" decoratif />
            </div>
          )}
        </div>
      )}
    </ContexteRideau.Provider>
  );
}

type PropsNoir = PropsLien & {
  /** Le souvenir dont le trait s'attarde dans le noir. */
  souvenir?: Souvenir | null;
  partTrait?: number | null;
  /** Transmis à la page d'arrivée (`location.state`). */
  etat?: unknown;
};

export function LienNoir({ to, souvenir, partTrait, etat, onClick, ...reste }: PropsNoir) {
  const traverser = useContext(ContexteRideau);
  return (
    <Link
      to={to}
      state={etat}
      {...reste}
      onClick={(e) => {
        onClick?.(e);
        if (!traverser || !clicSimple(e)) return;
        e.preventDefault();
        traverser(to, souvenir, partTrait, etat);
      }}
    />
  );
}

/**
 * Révèle en cascade, au défilement, les éléments qui arrivent sous le bas de l'écran.
 * Ce qui est déjà visible n'est jamais caché ; sans IntersectionObserver ou en mouvement
 * réduit, rien ne change.
 */
export function useRevele(selecteur: string, cle?: unknown) {
  useEffect(() => {
    void cle;
    if (mouvementReduit() || typeof IntersectionObserver === 'undefined') return;
    const elements = [...document.querySelectorAll<HTMLElement>(selecteur)].filter(
      (el) => el.getBoundingClientRect().top > window.innerHeight,
    );
    if (elements.length === 0) return;
    for (const el of elements) el.classList.add('revele-attente');
    const observateur = new IntersectionObserver(
      (entrees) => {
        let rang = 0;
        for (const entree of entrees) {
          if (!entree.isIntersecting) continue;
          const el = entree.target as HTMLElement;
          el.style.setProperty('--rang', String(rang++));
          el.classList.add('revele');
          el.classList.remove('revele-attente');
          observateur.unobserve(el);
        }
      },
      { rootMargin: '0px 0px -8% 0px' },
    );
    for (const el of elements) observateur.observe(el);
    return () => {
      observateur.disconnect();
      for (const el of elements) el.classList.remove('revele-attente', 'revele');
    };
  }, [selecteur, cle]);
}
