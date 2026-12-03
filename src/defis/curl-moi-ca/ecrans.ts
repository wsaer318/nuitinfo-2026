import type { EtatSouvenir, Musee } from '../../core/index.ts';
import { centrer, gras, LARGEUR, largeur, or, page, pale, regle } from './texte.ts';

function compte(n: number, singulier: string, pluriel: string): string {
  return `${n} ${n > 1 ? pluriel : singulier}`;
}

/**
 * Les commandes, chacune suivie de ce qu'elle montre. Les légendes sont alignées
 * en colonne ; si l'adresse du site est trop longue, elles passent à la ligne.
 */
function commandes(liste: readonly (readonly [string, string?])[]): string[] {
  const colonne = Math.max(...liste.filter(([, l]) => l).map(([c]) => largeur(c)));
  const plusLongue = Math.max(...liste.map(([, l]) => largeur(l ?? '')));
  const aCote = 2 + colonne + 2 + plusLongue <= LARGEUR;
  return liste.flatMap(([cmd, legende]) => {
    if (!legende) return [`  ${cmd}`];
    if (aCote) return [`  ${cmd.padEnd(colonne)}  ${pale(legende)}`];
    return [`  ${cmd}`, `      ${pale(legende)}`];
  });
}

/** L'écran d'accueil : le nom, le propos, l'état du musée et les commandes. */
export function accueil(musee: Musee, base: string): string {
  const etats: Record<EtatSouvenir, number> = { net: 0, voile: 0, 'presque-efface': 0 };
  for (const souvenir of musee.souvenirs) {
    const etat = musee.etat(souvenir.id)?.etat;
    if (etat) etats[etat] += 1;
  }
  const fragile = musee.plusMenaces(1)[0];

  return page([
    '',
    centrer(gras(or('RÉMANENCE'))),
    centrer("Le musée des réussites de l'Humanité, 2006-2046"),
    regle(),
    '',
    "  Vous revenez de 2046. Vos souvenirs s'effacent.",
    '  Chaque réussite, de 2006 à 2046, est un trait de lumière.',
    "  Un trait s'efface si personne ne le regarde : ravivez-le pour tout le monde.",
    '',
    `  ${[
      compte(etats.net, 'net', 'nets'),
      compte(etats.voile, 'voilé', 'voilés'),
      compte(etats['presque-efface'], 'presque effacé', 'presque effacés'),
    ].join(' · ')}`,
    ...(fragile ? [`  Le plus fragile : ${or(fragile.titre)} (${fragile.annee})`] : []),
    '',
    regle(),
    gras('  Commandes'),
    '',
    ...commandes([
      [`curl -sL ${base}/salles`, 'les six salles'],
      [`curl -sL ${base}/salles/soigner`, 'une salle'],
      [`curl -sL ${base}/souvenirs/IDENTIFIANT`, 'un souvenir et son trait'],
      [`curl -sL -X POST ${base}/souvenirs/IDENTIFIANT/raviver`],
    ]),
    '',
  ]);
}
