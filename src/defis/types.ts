import type { Hono } from 'hono';
import type { ComponentType } from 'react';
import type { Musee } from '../core/types.ts';

/**
 * Contrat d'un défi. Un défi est un dossier `src/defis/<nom>/` qui contient
 * `web.tsx`, `server.ts`, ou les deux. Le site les découvre tout seul : on
 * n'inscrit un défi nulle part ailleurs.
 *
 * Un dossier dont le nom commence par `_` est ignoré.
 */

/** Export par défaut de `web.tsx`. */
export interface DefiWeb {
  /** Nom affiché dans le menu. */
  titre: string;
  /** Page servie à l'adresse `/defis/<nom>`. */
  Page?: ComponentType;
  /** Composant monté sur toutes les pages (mascotte, loader, mode hors ligne…). */
  Widget?: ComponentType;
}

/**
 * Export par défaut de `server.ts`. Appelé avant les routes du sujet, donc un
 * défi peut aussi intercepter une requête existante (`app.use`). Les défis et
 * les routes du sujet partagent le même musée.
 */
export type DefiServeur = (app: Hono, nom: string, musee: Musee) => void;
