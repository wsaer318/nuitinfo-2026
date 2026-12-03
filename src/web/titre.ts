import { useEffect } from 'react';

const NOM = 'Rémanence';

/** Met à jour le titre de l'onglet : « Page · Rémanence », ou le nom seul au seuil. */
export function useTitre(titre: string | null): void {
  useEffect(() => {
    document.title = titre ? `${titre} · ${NOM}` : `${NOM}, le musée des réussites de l'Humanité`;
  }, [titre]);
}
