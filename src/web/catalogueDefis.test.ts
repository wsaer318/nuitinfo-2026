import { readdirSync } from 'node:fs';
import { expect, test } from 'vitest';
import { avecAdresse, DEFIS_PRESENTES } from './catalogueDefis.ts';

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
