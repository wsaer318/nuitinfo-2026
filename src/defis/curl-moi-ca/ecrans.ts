import {
  type EtatSouvenir,
  type Musee,
  natureDe,
  type Resultat,
  type Souvenir,
} from '../../core/index.ts';
import { traitEnTexte } from './braille.ts';
import { centrer, couper, cyan, gras, LARGEUR, largeur, or, page, pale, regle } from './texte.ts';

/** L'état écrit en toutes lettres : il n'est jamais porté par la couleur seule. */
const NOM_ETAT: Record<EtatSouvenir, string> = {
  net: 'net',
  voile: 'voilé',
  'presque-efface': 'presque effacé',
};

function compte(n: number, singulier: string, pluriel: string): string {
  return `${n} ${n > 1 ? pluriel : singulier}`;
}

/** « 2 nets · 3 voilés · 1 presque effacé » pour une liste de souvenirs. */
function bilan(musee: Musee, souvenirs: readonly Souvenir[]): string {
  const etats: Record<EtatSouvenir, number> = { net: 0, voile: 0, 'presque-efface': 0 };
  for (const souvenir of souvenirs) {
    const etat = musee.etat(souvenir.id)?.etat;
    if (etat) etats[etat] += 1;
  }
  return [
    compte(etats.net, 'net', 'nets'),
    compte(etats.voile, 'voilé', 'voilés'),
    compte(etats['presque-efface'], 'presque effacé', 'presque effacés'),
  ].join(' · ');
}

/** Coupe un texte trop long et le termine par « … ». */
function tronquer(texte: string, max: number): string {
  const lettres = [...texte];
  return lettres.length <= max ? texte : `${lettres.slice(0, max - 1).join('')}…`;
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
    ...frise(musee),
    '',
    `  ${bilan(musee, musee.souvenirs)}`,
    ...(fragile ? [`  Le plus fragile : ${or(fragile.titre)} (${fragile.annee})`] : []),
    '',
    regle(),
    gras('  Commandes'),
    '',
    ...commandes([
      [`curl -sL ${base}/salles`, 'les six salles'],
      [`curl -sL ${base}/salles/soigner`, 'une salle'],
      [`curl -sL ${base}/souvenirs/IDENTIFIANT`, 'un souvenir et son trait'],
      [`curl -sL ${base}/ephemere`, 'les cinq plus menacés'],
      [`curl -sL -X POST ${base}/souvenirs/IDENTIFIANT/raviver`],
    ]),
    '',
  ]);
}

/** Colonne d'une année sur la frise : 2006 tout à gauche, 2046 tout à droite. */
function colonneDe(annee: number): number {
  return Math.round(((annee - 2006) / 40) * (LARGEUR - 1));
}

/**
 * La frise de 2006 à 2046, sur deux lignes de 80 colonnes : un point par
 * souvenir, placé selon son année (or jusqu'à 2026, cyan ensuite, `○` s'il est
 * presque effacé), puis les années repères sous leurs colonnes.
 */
export function frise(musee: Musee): string[] {
  const cases: string[] = Array.from({ length: LARGEUR }, () => pale('─'));
  cases[colonneDe(2026)] = pale('┼');
  for (const s of musee.souvenirs) {
    const efface = musee.etat(s.id)?.etat === 'presque-efface';
    const couleur = s.annee > 2026 ? cyan : or;
    cases[colonneDe(s.annee)] = couleur(efface ? '○' : '●');
  }

  const reperes: string[] = Array.from({ length: LARGEUR }, () => ' ');
  for (const annee of [2006, 2026, 2046]) {
    // Chaque année est centrée sous sa colonne, sans sortir des 80 colonnes.
    const debut = Math.min(LARGEUR - 4, Math.max(0, colonneDe(annee) - 1));
    [...String(annee)].forEach((chiffre, i) => {
      reperes[debut + i] = chiffre;
    });
  }

  return [cases.join(''), pale(reperes.join(''))];
}

/** L'exposition éphémère : les cinq souvenirs les plus menacés, à raviver d'urgence. */
export function ephemere(musee: Musee, base: string): string {
  const blocs = musee.plusMenaces(5).flatMap((s) => {
    const connu = musee.etat(s.id)?.etat;
    const etat = `[${connu ? NOM_ETAT[connu] : 'inconnu'}]`;
    const place = LARGEUR - 2 - 4 - 2 - 1 - largeur(etat);
    const titre = tronquer(s.titre, place);
    const couleur = s.annee > 2026 ? cyan : or;
    return [
      `  ${s.annee}  ${couleur(titre)}${' '.repeat(place - largeur(titre) + 1)}${etat}`,
      // Une commande ne se coupe pas : elle est seule sur sa ligne.
      `        ${pale(`curl -sL -X POST ${base}/souvenirs/${s.id}/raviver`)}`,
      '',
    ];
  });

  return page([
    '',
    `  ${gras(or("L'exposition éphémère"))}`,
    regle(),
    "  Les cinq souvenirs les plus près de s'effacer. Ravivez-les pendant qu'il est",
    '  encore temps : chaque geste vaut pour tous les visiteurs.',
    '',
    ...blocs,
    regle(),
    '  Retour :',
    `    curl -sL ${base}/`,
    '',
  ]);
}

/** Les six salles, chacune avec son nombre de souvenirs, leur état et sa commande. */
export function salles(musee: Musee, base: string): string {
  const blocs = musee.salles.flatMap((s) => {
    const souvenirs = musee.souvenirs.filter((souvenir) => souvenir.salle === s.id);
    const nombre = compte(souvenirs.length, 'souvenir', 'souvenirs');
    const espace = Math.max(1, LARGEUR - 2 - largeur(s.nom) - largeur(nombre));
    return [
      `  ${gras(or(s.nom))}${' '.repeat(espace)}${nombre}`,
      `    ${bilan(musee, souvenirs)}`,
      `    ${pale(`curl -sL ${base}/salles/${s.id}`)}`,
      '',
    ];
  });

  return page([
    '',
    gras('  Les six salles'),
    regle(),
    '',
    ...blocs,
    regle(),
    // Une commande ne se coupe pas : elle est seule sur sa ligne, sous sa phrase.
    '  Retour :',
    `    curl -sL ${base}/`,
    '',
  ]);
}

/** Une salle : sa présentation puis ses souvenirs dans l'ordre du temps. `null` si elle n'existe pas. */
export function salle(musee: Musee, id: string, base: string): string | null {
  const s = musee.salles.find((candidate) => candidate.id === id);
  if (!s) return null;

  const souvenirs = musee.souvenirs
    .filter((souvenir) => souvenir.salle === id)
    .toSorted((a, b) => a.annee - b.annee);

  const lignes = souvenirs.flatMap((souvenir) => {
    const connu = musee.etat(souvenir.id)?.etat;
    const etat = `[${connu ? NOM_ETAT[connu] : 'inconnu'}]`;
    // 2 d'alinéa, 4 pour l'année, 2 d'espace, 1 avant l'état.
    const place = LARGEUR - 2 - 4 - 2 - 1 - largeur(etat);
    const titre = tronquer(souvenir.titre, place);
    const couleur = souvenir.annee > 2026 ? cyan : or;
    return [
      `  ${souvenir.annee}  ${couleur(titre)}${' '.repeat(place - largeur(titre) + 1)}${etat}`,
      `        ${pale(`/souvenirs/${souvenir.id}`)}`,
    ];
  });

  return page([
    '',
    `  ${gras(or(s.nom))}`,
    regle(),
    ...couper(s.presentation).map((ligne) => `  ${ligne}`),
    '',
    ...lignes,
    '',
    regle(),
    // Une commande ne se coupe pas : chacune est seule sur sa ligne, sous sa phrase.
    '  Ouvrir un souvenir :',
    `    curl -sL ${base}/souvenirs/IDENTIFIANT`,
    '  Retour :',
    `    curl -sL ${base}/salles`,
    '',
  ]);
}

/** Alinéa des paragraphes ; ils sont coupés pour finir avant la 79e colonne. */
const ALINEA = '  ';
const MESURE = 76;

function paragraphe(texte: string, habiller: (s: string) => string = (s) => s): string[] {
  return couper(texte, MESURE).map((ligne) => ALINEA + habiller(ligne));
}

/** Un souvenir : son cartel, son trait en braille, son état et la commande pour le raviver. */
export function souvenir(musee: Musee, id: string, base: string): string | null {
  const s = musee.souvenir(id);
  const etat = musee.etat(id);
  if (!s || !etat) return null;

  const couleur = natureDe(s) === 'archive' ? or : cyan;
  const provenance = s.source
    ? [...paragraphe(`Archive : ${s.source.reference}`), ALINEA + s.source.lien]
    : paragraphe("Rapporté : un souvenir du futur, qui n'est pas encore arrivé.");

  return page([
    '',
    ...paragraphe(s.titre, (ligne) => gras(couleur(ligne))),
    ...paragraphe(`${s.annee} · ${s.lieu}`),
    ...paragraphe(s.qui, pale),
    '',
    ...paragraphe(s.cartel),
    '',
    ...traitEnTexte(s.trait, etat.nettete).map((ligne) => ' '.repeat(20) + couleur(ligne)),
    ...paragraphe(s.evoque, pale),
    '',
    `${ALINEA}État : ${NOM_ETAT[etat.etat]} · ravivé ${etat.ravivages} fois`,
    ...provenance,
    regle(),
    // Une commande ne se coupe pas : chacune est seule sur sa ligne, sous sa phrase.
    `${ALINEA}Raviver ce souvenir pour tout le monde :`,
    `${ALINEA}  curl -sL -X POST ${base}/souvenirs/${s.id}/raviver`,
    '',
    `${ALINEA}Retour à la salle :`,
    `${ALINEA}  curl -sL ${base}/salles/${s.salle}`,
    '',
  ]);
}

const MESSAGES: Record<Exclude<Resultat, 'accepte'>, string> = {
  repete: 'Ce souvenir est déjà net : vous venez de le raviver.',
  sature: 'Le musée reprend son souffle. Réessayez dans une minute.',
  inconnu: 'Souvenir inconnu.',
};

/** La réponse à un ravivage fait depuis le terminal. */
export function ravivage(musee: Musee, id: string, resultat: Resultat, base: string): string {
  const s = musee.souvenir(id);
  const corps: string[] = [];
  if (resultat === 'accepte' && s) {
    const couleur = natureDe(s) === 'archive' ? or : cyan;
    corps.push(
      ...paragraphe(s.titre, (ligne) => gras(couleur(ligne))),
      '',
      ...traitEnTexte(s.trait, 1).map((ligne) => ' '.repeat(20) + couleur(ligne)),
      '',
      `${ALINEA}Ce souvenir est de nouveau net pour tous.`,
      `${ALINEA}Le musée a compté votre visite.`,
    );
  } else {
    if (s) corps.push(...paragraphe(s.titre, gras), '');
    corps.push(`${ALINEA}${MESSAGES[resultat === 'accepte' ? 'inconnu' : resultat]}`);
  }

  // L'identifiant reçu dans l'adresse n'est jamais recopié dans une commande :
  // un lien piégé pourrait sinon faire coller une commande dangereuse. La commande
  // proposée vient toujours du catalogue.
  const suite = s
    ? [`${ALINEA}Le revoir :`, `${ALINEA}  curl -sL ${base}/souvenirs/${s.id}`]
    : [`${ALINEA}Voir les salles :`, `${ALINEA}  curl -sL ${base}/salles`];

  return page([
    '',
    ...corps,
    regle(),
    // Une commande ne se coupe pas : elle est seule sur sa ligne, sous sa phrase.
    ...suite,
    '',
  ]);
}
