/** Types du musée. Les heures sont des millisecondes depuis 1970. */

/** Un point d'un trait, chaque coordonnée entre -1 et 1. */
export type Point = readonly [number, number, number];

export type IdSalle = 'soigner' | 'reparer' | 'explorer' | 'relier' | 'habiter' | 'cabinet';

export interface Salle {
  id: IdSalle;
  nom: string;
  presentation: string;
}

export interface Source {
  /** Titre et organisme, lisibles même si le lien meurt. */
  reference: string;
  lien: string;
  /** Date de relecture par l'équipe, au format AAAA-MM-JJ. */
  consulteLe: string;
}

export interface Souvenir {
  /** Stable une fois publié : les liens partagés et les défis en dépendent. */
  id: string;
  salle: IdSalle;
  annee: number;
  titre: string;
  lieu: string;
  qui: string;
  /** Commence par « Je me souviens », trois phrases au plus. */
  cartel: string;
  /** Obligatoire jusqu'à 2026, absente ensuite. */
  source?: Source;
  /** Pour un souvenir rapporté : ce qui est déjà décidé aujourd'hui, s'il y a lieu. */
  ancre?: Source;
  trait: readonly Point[];
  /** Ce que le trait représente, pour qui ne le voit pas. */
  evoque: string;
}

/** `archive` : réussite réelle, sourcée. `rapporte` : souvenir du futur. */
export type Nature = 'archive' | 'rapporte';

export type EtatSouvenir = 'net' | 'voile' | 'presque-efface';

export type Provenance = 'pages' | 'visite3d' | 'terminal' | 'assistant';

export interface Visite {
  id: string;
  souvenir: string;
  quand: number;
  provenance: Provenance;
}

export interface Promesse {
  souvenir: string;
  quand: number;
}

/** Une ligne du journal. Aucune ne contient de quoi identifier une personne. */
export type Ecriture =
  | { genre: 'ouverture'; quand: number }
  | ({ genre: 'visite' } & Visite)
  | ({ genre: 'promesse' } & Promesse);

/** Où les écritures sont gardées. Le serveur en fournit une version sur fichier. */
export interface Journal {
  lire(): Ecriture[];
  ajouter(ecriture: Ecriture): void;
}

export interface MemoireSouvenir {
  dernierRavivage: number | null;
  ravivages: number;
}

/** La mémoire commune, telle que `GET /api/memoire` la renvoie. */
export interface Memoire {
  maintenant: number;
  ouvertLe: number;
  souvenirs: Record<string, MemoireSouvenir>;
}

/** Où en est un souvenir à un instant donné. */
export interface Situation extends MemoireSouvenir {
  /** Part du trait dessinée, du plancher à 1. */
  nettete: number;
  etat: EtatSouvenir;
}

export type Resultat = 'accepte' | 'repete' | 'sature' | 'inconnu';

/** Réponse de `POST /api/souvenirs/:id/raviver` et de `Musee.raviver`. */
export interface ReponseRavivage {
  resultat: Resultat;
  /** Absente si le souvenir est inconnu. */
  etat?: Situation;
  /** Identifiant de la visite comptée, si `resultat` vaut `accepte`. */
  visite?: string;
}

/** Le musée tel que le lisent les routes du sujet et les défis. */
export interface Musee {
  readonly salles: readonly Salle[];
  readonly souvenirs: readonly Souvenir[];
  souvenir(id: string): Souvenir | undefined;
  memoire(): Memoire;
  etat(id: string): Situation | undefined;
  raviver(id: string, demande: { session: string; provenance: Provenance }): ReponseRavivage;
  visites(id?: string): Visite[];
  plusMenaces(n: number): Souvenir[];
  promettre(id: string): boolean;
  promesses(): Record<string, number>;
}
