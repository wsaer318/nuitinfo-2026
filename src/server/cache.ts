/**
 * Combien de temps le navigateur peut garder une réponse du site.
 *
 * Les fichiers de `/assets/` portent une empreinte dans leur nom : une nouvelle version en
 * change le nom, ils peuvent donc être gardés un an. La page, elle, doit toujours être
 * revalidée : sinon, après une mise en ligne, le navigateur continue d'afficher l'ancienne.
 */
export function politiqueCache(chemin: string): string {
  return chemin.startsWith('/assets/') ? 'public, max-age=31536000, immutable' : 'no-cache';
}
