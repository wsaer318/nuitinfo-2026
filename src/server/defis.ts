import { existsSync, readdirSync } from 'node:fs';
import type { DefiServeur } from '../defis/types.ts';

const racine = new URL('../defis/', import.meta.url);

export interface DefiCharge {
  nom: string;
  brancher: DefiServeur;
}

/**
 * Charge le `server.ts` de chaque dossier de `src/defis/`. Un défi qui échoue
 * au chargement est signalé puis ignoré : il ne doit pas empêcher le site de
 * démarrer.
 */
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
      console.error(`[défi ${nom}] ignoré, chargement impossible :`, erreur);
    }
  }
  return defis;
}
