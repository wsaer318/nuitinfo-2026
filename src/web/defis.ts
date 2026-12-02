import type { DefiWeb } from '../defis/types.ts';

export interface DefiMonte extends DefiWeb {
  /** Nom du dossier, repris dans l'adresse `/defis/<nom>`. */
  nom: string;
}

// Vite repère à la compilation tous les `src/defis/<nom>/web.tsx`,
// sauf ceux des dossiers qui commencent par `_`.
const modules = import.meta.glob<{ default: DefiWeb }>(
  ['../defis/*/web.tsx', '!../defis/_*/web.tsx'],
  { eager: true },
);

export const defis: DefiMonte[] = Object.entries(modules)
  .map(([chemin, module]) => ({ nom: chemin.split('/').at(-2) ?? chemin, ...module.default }))
  .sort((a, b) => a.nom.localeCompare(b.nom));
