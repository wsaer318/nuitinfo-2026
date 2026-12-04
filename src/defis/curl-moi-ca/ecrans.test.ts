import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { accueil, ephemere, frise, ravivage, salle, salles, souvenir } from './ecrans.ts';
import { largeur, sansCouleur } from './texte.ts';

const musee = creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
const base = 'http://exemple.test';
const ecran = accueil(musee, base);

function lignesTrop(texte: string): string[] {
  return texte.split('\n').filter((ligne) => largeur(ligne) > 80);
}

test("l'accueil porte le nom et la commande des salles", () => {
  expect(ecran).toContain('RÉMANENCE');
  expect(ecran).toContain('curl -sL http://exemple.test/salles');
});

test("l'accueil ne contient aucune balise", () => {
  expect(ecran).not.toContain('<');
  expect(ecran).not.toContain('>');
});

test("chaque ligne de l'accueil tient en 80 colonnes", () => {
  for (const ligne of ecran.split('\n')) expect(largeur(ligne)).toBeLessThanOrEqual(80);
});

test("l'accueil finit par un saut de ligne", () => {
  expect(ecran.endsWith('\n')).toBe(true);
});

test('les six salles sont listées avec leur commande', () => {
  const texte = salles(musee, base);
  for (const s of musee.salles) expect(texte).toContain(s.nom);
  expect(texte).toContain('curl -sL http://exemple.test/salles/soigner');
});

test('une salle liste ses souvenirs avec leur chemin', () => {
  expect(salle(musee, 'explorer', base)).toContain('/souvenirs/onde-gravitationnelle-2015');
});

test('une salle inconnue ne donne pas d’écran', () => {
  expect(salle(musee, 'inconnue', base)).toBeNull();
});

/** Un lien ou une commande ne se coupe pas : seules ces lignes peuvent dépasser 80 colonnes. */
function insecable(ligne: string): boolean {
  const debut = sansCouleur(ligne).trimStart();
  return debut.startsWith('http') || debut.startsWith('curl ');
}

test('les écrans des salles tiennent en 80 colonnes', () => {
  expect(lignesTrop(salles(musee, base))).toEqual([]);
  for (const s of musee.salles) expect(lignesTrop(salle(musee, s.id, base) ?? '')).toEqual([]);
});

test('avec l’adresse en ligne, seules les commandes et les liens dépassent 80 colonnes', () => {
  const enLigne = 'https://nuitinfo-2026-remanence.onrender.com';
  const ecrans = [
    accueil(musee, enLigne),
    salles(musee, enLigne),
    ephemere(musee, enLigne),
    ...musee.salles.map((s) => salle(musee, s.id, enLigne)),
  ];
  for (const ecran of ecrans) {
    expect(lignesTrop(ecran ?? '').filter((l) => !insecable(l))).toEqual([]);
  }
});

test("l'écran d'une archive porte son titre, sa source et son trait", () => {
  const texte = souvenir(musee, 'onde-gravitationnelle-2015', base) ?? '';
  expect(texte).toContain("Le jour où l'on a entendu l'espace-temps");
  expect(texte).toContain('Archive :');
  expect(/[\u2801-\u28ff]/.test(texte)).toBe(true);
});

test("l'écran d'un souvenir rapporté n'a pas d'archive", () => {
  const texte = souvenir(musee, 'premiere-vague-lisa-2037', base) ?? '';
  expect(texte).toContain('Rapporté :');
  expect(texte).not.toContain('Archive :');
});

test("chaque ligne d'un souvenir tient en 80 colonnes, sauf un lien ou une commande", () => {
  for (const s of musee.souvenirs) {
    const lignes = lignesTrop(souvenir(musee, s.id, base) ?? '');
    expect(lignes.filter((l) => !insecable(l))).toEqual([]);
  }
});

test('un souvenir inconnu ne donne pas d’écran', () => {
  expect(souvenir(musee, 'inconnu', base)).toBeNull();
});

test('chaque réponse de ravivage dit ce qui s’est passé et tient en 80 colonnes', () => {
  const id = 'onde-gravitationnelle-2015';
  const attendus = {
    accepte: 'de nouveau net pour tous',
    repete: 'déjà net',
    sature: 'reprend son souffle',
    inconnu: 'Souvenir inconnu',
  } as const;
  for (const [resultat, phrase] of Object.entries(attendus)) {
    const texte = ravivage(musee, id, resultat as keyof typeof attendus, base);
    expect(texte).toContain(phrase);
    expect(texte).toContain(`curl -sL http://exemple.test/souvenirs/${id}`);
    expect(lignesTrop(texte).filter((l) => !insecable(l))).toEqual([]);
  }
});

test('la frise tient sur deux lignes de 80 colonnes exactement', () => {
  const lignes = frise(musee);
  expect(lignes).toHaveLength(2);
  for (const ligne of lignes) expect(largeur(ligne)).toBe(80);
  expect(sansCouleur(lignes[1] ?? '')).toMatch(/^2006 .*2026.* 2046$/);
});

test('la frise porte un point par année de souvenir', () => {
  // Plusieurs souvenirs partagent une année, donc une colonne : au moins 20 points.
  const points = [...sansCouleur(frise(musee)[0] ?? '')].filter((c) => c === '●' || c === '○');
  expect(points.length).toBeGreaterThanOrEqual(20);
});

test('l’accueil montre la frise et la commande de l’exposition éphémère', () => {
  expect(ecran).toContain(frise(musee)[0]);
  expect(ecran).toContain('curl -sL http://exemple.test/ephemere');
});

test('l’exposition éphémère propose de raviver cinq souvenirs', () => {
  const texte = ephemere(musee, base);
  expect(texte.match(/curl -sL -X POST \S+\/raviver/g)).toHaveLength(5);
  expect(lignesTrop(texte).filter((l) => !insecable(l))).toEqual([]);
});
