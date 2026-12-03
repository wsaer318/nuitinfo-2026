import { appendFileSync, mkdirSync, mkdtempSync, readFileSync, rmdirSync, rmSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { expect, test, vi } from 'vitest';
import { creerMusee } from '../core/index.ts';
import { journalSurFichier } from './journal.ts';

test('le journal relit les visites et récupère après des lignes illisibles', () => {
  const racine = resolve('donnees-essai');
  mkdirSync(racine, { recursive: true });
  const dossier = mkdtempSync(join(racine, 'journal-'));
  const chemin = join(dossier, 'visites.jsonl');
  const avertissement = vi.spyOn(console, 'warn').mockImplementation(() => {});
  const id = 'onde-gravitationnelle-2015';
  const demande = { provenance: 'assistant', session: 'valeur-privee' } as const;

  try {
    const journal = journalSurFichier(dossier);
    const musee = creerMusee(journal, { ouvertLe: 100, horloge: () => 200 });
    expect(musee.raviver(id, demande).visite).toBe('v1');
    appendFileSync(
      chemin,
      '{"genre":"visite","quand":200}\n' +
        JSON.stringify({
          genre: 'visite',
          id: 'v3',
          souvenir: id,
          quand: 250,
          provenance: 'pages',
        }) +
        '\n{"incomplet":',
      'utf8',
    );

    const relu = creerMusee(journalSurFichier(dossier), { ouvertLe: 999, horloge: () => 300 });
    expect(avertissement).toHaveBeenCalledTimes(2);
    expect(relu.memoire()).toMatchObject({ ouvertLe: 100, maintenant: 300 });
    expect(relu.visites(id)).toEqual([
      { id: 'v1', souvenir: id, quand: 200, provenance: 'assistant' },
      { id: 'v3', souvenir: id, quand: 250, provenance: 'pages' },
    ]);
    expect(relu.raviver(id, demande).visite).toBe('v4');

    const redemarre = creerMusee(journalSurFichier(dossier));
    expect(redemarre.etat(id)).toMatchObject({ dernierRavivage: 300, ravivages: 3 });
    const contenu = readFileSync(chemin, 'utf8');
    expect(contenu).toContain('\n{"genre":"visite","id":"v4"');
    expect(contenu).not.toContain('valeur-privee');
  } finally {
    avertissement.mockRestore();
    rmSync(chemin, { force: true });
    rmdirSync(dossier);
  }
});
