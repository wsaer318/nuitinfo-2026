/** Outils de mise en page pour un terminal de 80 colonnes. */

export const LARGEUR = 80;

const ESC = String.fromCharCode(27);
const COULEURS = new RegExp(`${ESC}\\[[0-9;]*m`, 'g');

/** Retire les codes de couleur ANSI. */
export function sansCouleur(s: string): string {
  return s.replace(COULEURS, '');
}

/** Nombre de caractères visibles, couleurs exclues. */
export function largeur(s: string): number {
  return [...sansCouleur(s)].length;
}

/**
 * Coupe un paragraphe en lignes d'au plus `max` caractères, sans couper un mot.
 * Un mot plus long que `max` reste entier, seul sur sa ligne.
 */
export function couper(texte: string, max = 78): string[] {
  const lignes: string[] = [];
  let ligne = '';
  for (const mot of texte.split(/\s+/)) {
    if (!mot) continue;
    if (!ligne) {
      ligne = mot;
    } else if (largeur(ligne) + 1 + largeur(mot) <= max) {
      ligne += ` ${mot}`;
    } else {
      lignes.push(ligne);
      ligne = mot;
    }
  }
  if (ligne) lignes.push(ligne);
  return lignes;
}

/** Ajoute des espaces à gauche pour centrer `s` sur `max` colonnes. */
export function centrer(s: string, max = LARGEUR): string {
  return ' '.repeat(Math.max(0, Math.floor((max - largeur(s)) / 2))) + s;
}

/** Une ligne de 80 fois le signe. */
export function regle(signe = '─'): string {
  return signe.repeat(LARGEUR);
}

export const or = (s: string): string => `${ESC}[33m${s}${ESC}[0m`;
export const cyan = (s: string): string => `${ESC}[36m${s}${ESC}[0m`;
export const pale = (s: string): string => `${ESC}[2m${s}${ESC}[0m`;
export const gras = (s: string): string => `${ESC}[1m${s}${ESC}[0m`;

/** Joint les lignes d'un écran, avec un saut de ligne final. */
export function page(lignes: readonly string[]): string {
  return `${lignes.join('\n')}\n`;
}
