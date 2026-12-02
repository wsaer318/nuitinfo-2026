/**
 * Cœur du projet : les données et les règles du sujet national.
 *
 * Rien ici ne connaît HTTP, React ni les défis. Le site, la sortie texte, un
 * serveur MCP ou une IA lisent tous ce même cœur.
 */

export interface Etat {
  projet: string;
  message: string;
}

export function etat(): Etat {
  return {
    projet: "Nuit de l'Info 2026",
    message: 'Le sujet national arrive le jeudi 3 décembre à 16h39.',
  };
}
