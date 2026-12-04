/**
 * Cœur du projet : les données et les règles du sujet national.
 *
 * Rien ici ne connaît HTTP, React ni les défis. Le site, la sortie texte, un
 * serveur MCP ou une IA lisent tous ce même cœur.
 */

export { SALLES } from './catalogue/salles.ts';
export { SOUVENIRS } from './catalogue/souvenirs.ts';
export { NB_POINTS } from './catalogue/traits.ts';
export { plusMenaces } from './classement.ts';
export { licenceLibre, problemesImage } from './images.ts';
export { creerMusee, journalEnMemoire } from './musee.ts';
export { etatDe, natureDe, partDessinee, situationDe } from './nettete.ts';
export { deciderRavivage } from './ravivage.ts';
export * from './types.ts';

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
