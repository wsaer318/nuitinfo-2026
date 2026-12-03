import { appendFileSync, mkdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { estProvenance } from '../core/ravivage.ts';
import type { Ecriture, Journal } from '../core/types.ts';

function lireEcriture(ligne: string): Ecriture | undefined {
  const valeur: unknown = JSON.parse(ligne);
  if (
    !valeur ||
    typeof valeur !== 'object' ||
    !('genre' in valeur) ||
    !('quand' in valeur) ||
    typeof valeur.quand !== 'number' ||
    !Number.isFinite(valeur.quand)
  )
    return undefined;
  const { genre, quand } = valeur;
  if (genre === 'ouverture') return { genre, quand };
  if (!('souvenir' in valeur) || typeof valeur.souvenir !== 'string') return undefined;
  const { souvenir } = valeur;
  if (genre === 'promesse') return { genre, quand, souvenir };
  if (
    genre === 'visite' &&
    'id' in valeur &&
    typeof valeur.id === 'string' &&
    'provenance' in valeur &&
    estProvenance(valeur.provenance)
  )
    return { genre, quand, souvenir, id: valeur.id, provenance: valeur.provenance };
  return undefined;
}

export function journalSurFichier(dossier = process.env.DOSSIER_DONNEES ?? 'donnees'): Journal {
  mkdirSync(dossier, { recursive: true });
  const chemin = join(dossier, 'visites.jsonl');
  appendFileSync(chemin, '');
  const contenu = readFileSync(chemin, 'utf8');
  let separateurNecessaire = contenu.length > 0 && !contenu.endsWith('\n');
  const ecritures: Ecriture[] = [];

  for (const [index, ligne] of contenu.split('\n').entries()) {
    if (!ligne.trim()) continue;
    try {
      const ecriture = lireEcriture(ligne);
      if (ecriture) {
        ecritures.push(ecriture);
        continue;
      }
    } catch (erreur) {
      if (!(erreur instanceof SyntaxError)) throw erreur;
    }
    console.warn(`[journal] Ligne ${index + 1} illisible dans visites.jsonl, ignorée.`);
  }

  return {
    lire: () => ecritures.map((ecriture) => ({ ...ecriture })),
    ajouter(ecriture) {
      const ligne = `${separateurNecessaire ? '\n' : ''}${JSON.stringify(ecriture)}\n`;
      // Si l'ajout est interrompu, le prochain commence sur une ligne distincte.
      separateurNecessaire = true;
      appendFileSync(chemin, ligne, 'utf8');
      separateurNecessaire = false;
      ecritures.push({ ...ecriture });
    },
  };
}
