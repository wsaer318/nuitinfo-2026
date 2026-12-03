import { existsSync, readdirSync } from 'node:fs';
import { Hono } from 'hono';
import type { Musee } from '../core/types.ts';
import type { DefiServeur } from '../defis/types.ts';

const racine = new URL('../defis/', import.meta.url);

/** Avec `DEFIS_STRICTS=1`, un défi défaillant arrête tout : c'est le réglage de `npm run check`. */
const strict = process.env.DEFIS_STRICTS === '1';

export interface DefiCharge {
  nom: string;
  brancher: DefiServeur;
}

function signaler(nom: string, etape: string, erreur: unknown): void {
  if (strict) throw new Error(`[défi ${nom}] ${etape} impossible`, { cause: erreur });
  console.error(`[défi ${nom}] ignoré, ${etape} impossible :`, erreur);
}

/** Charge le `server.ts` de chaque dossier de `src/defis/`, sauf ceux qui commencent par `_`. */
export async function chargerDefisServeur(): Promise<DefiCharge[]> {
  const dossiers = readdirSync(racine, { withFileTypes: true })
    .filter((e) => e.isDirectory() && !e.name.startsWith('_'))
    .map((e) => e.name)
    .sort();

  const defis: DefiCharge[] = [];
  for (const nom of dossiers) {
    const fichier = new URL(`${nom}/server.ts`, racine);
    if (!existsSync(fichier)) continue;
    try {
      const module: { default?: unknown } = await import(fichier.href);
      if (typeof module.default !== 'function') {
        throw new Error('server.ts doit exporter une fonction par défaut');
      }
      defis.push({ nom, brancher: module.default as DefiServeur });
    } catch (erreur) {
      signaler(nom, 'chargement', erreur);
    }
  }
  return defis;
}

/**
 * Branche chaque défi sur sa propre application, puis la monte sur `app`
 * seulement si le branchement a réussi. Un défi qui échoue à mi-chemin ne
 * laisse donc ni route ni middleware derrière lui.
 *
 * Renvoie les noms des défis réellement actifs.
 */
export function brancherDefis(app: Hono, defis: DefiCharge[], musee: Musee): string[] {
  const actifs: string[] = [];
  for (const defi of defis) {
    const sousApp = new Hono();
    try {
      defi.brancher(sousApp, defi.nom, musee);
    } catch (erreur) {
      signaler(defi.nom, 'branchement', erreur);
      continue;
    }
    app.route('/', sousApp);
    actifs.push(defi.nom);
  }
  return actifs;
}
