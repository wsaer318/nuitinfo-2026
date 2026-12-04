import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { adresseDocument, avecAdresse, DEFIS_PRESENTES } from './catalogueDefis.ts';

test('chaque document lié existe dans le dépôt, ancre comprise', () => {
  const racine = new URL('../../', import.meta.url);
  for (const defi of DEFIS_PRESENTES) {
    for (const document of defi.documents) {
      const [chemin = '', ancre] = document.chemin.split('#');
      const fichier = new URL(chemin, racine);
      expect(existsSync(fichier), document.chemin).toBe(true);
      expect(statSync(fichier).isDirectory(), document.chemin).toBe(document.dossier === true);
      if (ancre) {
        // L'ancre de GitHub : le titre en minuscules, la ponctuation ôtée, les espaces en tirets.
        const ancres = readFileSync(fichier, 'utf8')
          .split('\n')
          .filter((ligne) => ligne.startsWith('#'))
          .map((ligne) =>
            ligne
              .replace(/^#+\s*/, '')
              .toLowerCase()
              .replace(/[^\p{L}\p{N} -]/gu, '')
              .replaceAll(' ', '-'),
          );
        expect(ancres, document.chemin).toContain(ancre);
      }
    }
  }
});

test("un document s'ouvre sur la branche en ligne du dépôt public", () => {
  expect(adresseDocument({ libelle: 'Rendu', chemin: 'specs/x/rendu.md' })).toBe(
    'https://github.com/wsaer318/nuitinfo-2026/blob/main/specs/x/rendu.md',
  );
  expect(adresseDocument({ libelle: 'Skill', chemin: 'specs/x/skill', dossier: true })).toBe(
    'https://github.com/wsaer318/nuitinfo-2026/tree/main/specs/x/skill',
  );
});

test('chaque dossier de défi du dépôt est présenté au visiteur', () => {
  const dossiers = readdirSync(new URL('../defis/', import.meta.url), { withFileTypes: true })
    .filter((d) => d.isDirectory() && !d.name.startsWith('_'))
    .map((d) => d.name);
  const presentes = DEFIS_PRESENTES.map((d) => d.dossier);
  for (const dossier of dossiers) expect(presentes).toContain(dossier);
});

test('cinq défis au plus, chacun avec un nom et un porteur', () => {
  expect(DEFIS_PRESENTES.length).toBeLessThanOrEqual(5);
  for (const defi of DEFIS_PRESENTES) {
    expect(defi.nom).not.toBe('');
    expect(defi.porteur).not.toBe('');
  }
});

test('une page de défi suppose un dossier', () => {
  for (const defi of DEFIS_PRESENTES) {
    if (defi.acces.type === 'page') expect(defi.dossier).not.toBeNull();
  }
});

test("l'adresse du site remplace ADRESSE, sans barre en trop", () => {
  expect(avecAdresse('curl -sL ADRESSE', 'https://exemple.test/')).toBe(
    'curl -sL https://exemple.test',
  );
  expect(avecAdresse('ADRESSE/mcp', 'http://localhost:3000')).toBe('http://localhost:3000/mcp');
});
