import type { Point } from '../../core/index.ts';

// Un caractère braille contient 2 colonnes et 4 lignes de points.
// BITS[ligne][colonne] donne le bit du point à allumer.
const BITS = [
  [0x01, 0x08],
  [0x02, 0x10],
  [0x04, 0x20],
  [0x40, 0x80],
] as const;

/**
 * Dessine un trait en caractères braille.
 * `part` (0 à 1) est la part du trait dessinée, depuis son début.
 * Renvoie `hauteur` lignes de `largeur` caractères chacune.
 */
export function traitEnTexte(
  points: readonly Point[],
  part: number,
  largeur = 40,
  hauteur = 12,
): string[] {
  const colonnes = largeur * 2;
  const lignes = hauteur * 4;
  const grille: number[][] = Array.from({ length: hauteur }, () =>
    new Array<number>(largeur).fill(0),
  );

  function allumer(x: number, y: number): void {
    // x de -1 (gauche) à 1 (droite) ; y de -1 (bas) à 1 (haut).
    const px = Math.min(colonnes - 1, Math.max(0, Math.round(((x + 1) / 2) * (colonnes - 1))));
    const py = Math.min(lignes - 1, Math.max(0, Math.round(((1 - y) / 2) * (lignes - 1))));
    const rangee = grille[Math.floor(py / 4)];
    const bit = BITS[py % 4]?.[px % 2];
    if (rangee && bit !== undefined) {
      rangee[Math.floor(px / 2)] = (rangee[Math.floor(px / 2)] ?? 0) | bit;
    }
  }

  const fin = Math.max(0, Math.min(1, part)) * (points.length - 1);
  for (let i = 0; i < points.length - 1 && i < fin; i++) {
    const a = points[i];
    const b = points[i + 1];
    if (!a || !b) continue;
    // Le dernier segment peut n'être dessiné qu'en partie.
    const portion = Math.min(1, fin - i);
    const pas = 24;
    for (let k = 0; k <= pas * portion; k++) {
      const t = k / pas;
      allumer(a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t);
    }
  }

  return grille.map((rangee) => rangee.map((bits) => String.fromCodePoint(0x2800 + bits)).join(''));
}
