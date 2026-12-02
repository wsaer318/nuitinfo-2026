import type { DefiWeb } from '../defis/types.ts';

export interface DefiMonte extends DefiWeb {
  /** Nom du dossier, repris dans l'adresse `/defis/<nom>`. */
  nom: string;
}

// Vite repère à la compilation tous les `src/defis/<nom>/web.tsx`, sauf ceux
// des dossiers qui commencent par `_`. Chaque défi est un fichier séparé,
// chargé à part : s'il échoue, les autres et le site continuent.
const modules = import.meta.glob<{ default?: DefiWeb }>([
  '../defis/*/web.tsx',
  '!../defis/_*/web.tsx',
]);

async function charger(
  chemin: string,
  importer: () => Promise<{ default?: DefiWeb }>,
): Promise<DefiMonte | null> {
  const nom = chemin.split('/').at(-2) ?? chemin;
  try {
    const defi = (await importer()).default;
    if (!defi?.titre) throw new Error('web.tsx doit exporter par défaut un objet avec un titre');
    return { nom, ...defi };
  } catch (erreur) {
    console.error(`[défi ${nom}] ignoré, chargement impossible :`, erreur);
    return null;
  }
}

export async function chargerDefis(): Promise<DefiMonte[]> {
  const charges = await Promise.all(
    Object.entries(modules).map(([chemin, importer]) => charger(chemin, importer)),
  );
  return charges.filter((d) => d !== null).sort((a, b) => a.nom.localeCompare(b.nom));
}
