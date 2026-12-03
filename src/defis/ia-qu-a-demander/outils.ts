/**
 * La logique des outils MCP, sans MCP : chaque fonction lit le musée et
 * renvoie un objet simple. `server.ts` ne fait que les exposer.
 */
import type { EtatSouvenir, IdSalle, Musee, Souvenir } from '../../core/types.ts';

export const ETATS: readonly EtatSouvenir[] = ['net', 'voile', 'presque-efface'];

/** Résultats au plus pour une recherche. */
export const MAX_RESULTATS = 10;
export const MAX_TEXTE = 80;
export const MAX_MENACES = 10;

export interface SalleResumee {
  id: IdSalle;
  nom: string;
  presentation: string;
  souvenirs: { total: number; nets: number; voiles: number; presqueEffaces: number };
}

export interface SouvenirTrouve {
  id: string;
  titre: string;
  annee: number;
  salle: IdSalle;
  etat: EtatSouvenir;
}

export interface FicheSouvenir {
  id: string;
  titre: string;
  salle: IdSalle;
  annee: number;
  lieu: string;
  qui: string;
  cartel: string;
  etat: EtatSouvenir;
  /** Part du trait encore dessinée, entre 0 et 1. */
  nettete: number;
  ravivages: number;
  /** Une référence pour une archive ; « rapporté » pour un souvenir du futur. */
  source: { reference: string; lien: string } | 'rapporté';
  /** Ce que le trait dessine, pour qui ne le voit pas. */
  evoque: string;
}

/** Minuscules, sans accents ni apostrophes typographiques : « Élan’ » devient « elan' ». */
export function normaliser(texte: string): string {
  return texte.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’‘]/g, "'").toLowerCase();
}

function etatDe(musee: Musee, souvenir: Souvenir): EtatSouvenir {
  return musee.etat(souvenir.id)?.etat ?? 'net';
}

function resumer(musee: Musee, souvenir: Souvenir): SouvenirTrouve {
  return {
    id: souvenir.id,
    titre: souvenir.titre,
    annee: souvenir.annee,
    salle: souvenir.salle,
    etat: etatDe(musee, souvenir),
  };
}

export function listerSalles(musee: Musee): SalleResumee[] {
  return musee.salles.map((salle) => {
    const etats = musee.souvenirs
      .filter((souvenir) => souvenir.salle === salle.id)
      .map((souvenir) => etatDe(musee, souvenir));
    return {
      id: salle.id,
      nom: salle.nom,
      presentation: salle.presentation,
      souvenirs: {
        total: etats.length,
        nets: etats.filter((etat) => etat === 'net').length,
        voiles: etats.filter((etat) => etat === 'voile').length,
        presqueEffaces: etats.filter((etat) => etat === 'presque-efface').length,
      },
    };
  });
}

/**
 * Cherche chaque mot de `texte` dans le titre, le cartel, le lieu, les
 * personnes et la description du trait. Tous les mots doivent s'y trouver ;
 * un texte sans aucun mot ne trouve rien.
 */
export function chercherSouvenirs(
  musee: Musee,
  demande: { texte: string; salle?: IdSalle; etat?: EtatSouvenir },
): SouvenirTrouve[] {
  const mots = normaliser(demande.texte).split(/\s+/).filter(Boolean);
  // Sans aucun mot, tout correspondrait : une recherche vide ne trouve rien.
  if (mots.length === 0) return [];
  return musee.souvenirs
    .filter((souvenir) => demande.salle === undefined || souvenir.salle === demande.salle)
    .filter((souvenir) => {
      const champs = normaliser(
        [souvenir.titre, souvenir.cartel, souvenir.lieu, souvenir.qui, souvenir.evoque].join(' '),
      );
      return mots.every((mot) => champs.includes(mot));
    })
    .map((souvenir) => resumer(musee, souvenir))
    .filter((trouve) => demande.etat === undefined || trouve.etat === demande.etat)
    .slice(0, MAX_RESULTATS);
}

/** La fiche complète d'un souvenir, ou `undefined` si l'identifiant est inconnu. */
export function lireSouvenir(musee: Musee, id: string): FicheSouvenir | undefined {
  const souvenir = musee.souvenir(id);
  const situation = musee.etat(id);
  if (!souvenir || !situation) return undefined;
  return {
    id: souvenir.id,
    titre: souvenir.titre,
    salle: souvenir.salle,
    annee: souvenir.annee,
    lieu: souvenir.lieu,
    qui: souvenir.qui,
    cartel: souvenir.cartel,
    etat: situation.etat,
    nettete: Math.round(situation.nettete * 100) / 100,
    ravivages: situation.ravivages,
    source: souvenir.source
      ? { reference: souvenir.source.reference, lien: souvenir.source.lien }
      : 'rapporté',
    evoque: souvenir.evoque,
  };
}

/** Les `nombre` souvenirs les plus près de disparaître, du plus fragile au moins fragile. */
export function souvenirsMenaces(musee: Musee, nombre: number): SouvenirTrouve[] {
  return musee.plusMenaces(nombre).map((souvenir) => resumer(musee, souvenir));
}
