import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { accueil } from './ecrans.ts';
import { largeur } from './texte.ts';

const musee = creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
const ecran = accueil(musee, 'http://exemple.test');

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
