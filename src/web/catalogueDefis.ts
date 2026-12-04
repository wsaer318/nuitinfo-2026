/**
 * Les cinq défis relevés par l'équipe, tels que le visiteur les découvre sur la
 * page « Les défis ». Ce n'est pas le code des défis : seulement ce qu'il faut
 * pour les trouver et les essayer. Un défi n'est inscrit nulle part ailleurs.
 */

export type Acces =
  /** Une page du site, servie à `/defis/<dossier>`. */
  | { type: 'page'; libelle: string }
  /** Une commande à taper dans un terminal ; `ADRESSE` devient l'adresse du site. */
  | { type: 'terminal'; commande: string; precision: string }
  /** Une adresse à donner à un assistant ; `ADRESSE` devient l'adresse du site. */
  | { type: 'assistant'; adresse: string; precision: string }
  /** Un livrable qui ne vit pas sur le site. */
  | { type: 'hors-site'; precision: string };

/** Un document remis au jury, lu sur le dépôt public. */
export interface DocumentDefi {
  libelle: string;
  /** Chemin dans le dépôt, éventuellement suivi d'une ancre (`README.md#…`). */
  chemin: string;
  /** Un dossier s'ouvre en arborescence, un fichier en lecture. */
  dossier?: true;
}

/** Le dépôt public : les documents s'y lisent sur la branche en ligne. */
export const DEPOT = 'https://github.com/wsaer318/nuitinfo-2026';

/** L'adresse d'un document sur le dépôt public. */
export function adresseDocument(document: DocumentDefi): string {
  return `${DEPOT}/${document.dossier ? 'tree' : 'blob'}/main/${document.chemin}`;
}

export interface DefiPresente {
  /** Dossier du défi dans `src/defis/`, s'il en a un. */
  dossier: string | null;
  nom: string;
  porteur: string;
  /** Ce que le défi devient dans le musée, en une ou deux phrases. */
  resume: string;
  acces: Acces;
  /** Ce qu'on lit pour comprendre le défi : rendu, mode d'emploi, livrable. */
  documents: readonly DocumentDefi[];
}

export const DEFIS_PRESENTES: readonly DefiPresente[] = [
  {
    dossier: 'curl-moi-ca',
    nom: 'curl-moi ça',
    porteur: 'Othila Academy',
    resume:
      'Le musée au terminal : le seuil, les salles, chaque souvenir avec son trait dessiné en caractères braille, et la commande pour le raviver.',
    acces: {
      type: 'terminal',
      commande: 'curl -sL ADRESSE',
      precision: 'Sous Windows, dans PowerShell, tapez curl.exe au lieu de curl.',
    },
    documents: [{ libelle: 'Rendu', chemin: 'specs/002-curl-moi-ca/rendu.md' }],
  },
  {
    dossier: 'ia-qu-a-demander',
    nom: 'IA qu’à demander',
    porteur: 'Cyberg',
    resume:
      'Un serveur MCP : un assistant peut parcourir les salles, chercher un souvenir et le raviver pour quelqu’un. Il compte alors comme un visiteur.',
    acces: {
      type: 'assistant',
      adresse: 'ADRESSE/mcp',
      precision:
        'À ajouter comme serveur MCP en HTTP dans un assistant qui les accepte. Aucun compte n’est demandé.',
    },
    documents: [
      { libelle: 'README', chemin: 'src/defis/ia-qu-a-demander/README.md' },
      { libelle: 'Rendu', chemin: 'specs/003-ia-qu-a-demander/rendu.md' },
    ],
  },
  {
    dossier: 'data-detective',
    nom: 'Data Detective',
    porteur: 'BGH Experts & Conseils',
    resume:
      'Peut-on se fier au chiffre « souvenir le plus ravivé » ? La preuve, visite par visite, une anomalie rejouée, et la décision de la corriger ou non.',
    acces: { type: 'page', libelle: 'Ouvrir Data Detective' },
    documents: [{ libelle: 'Rendu', chemin: 'specs/004-data-detective/rendu.md' }],
  },
  {
    dossier: 'bug-dans-la-matrice',
    nom: 'Bug dans la matrice',
    porteur: 'CESI Saint-Nazaire',
    resume:
      'La mémoire du visiteur se trompe : quelques souvenirs du futur portent un détail qui ne tient pas debout. À vous de les trouver.',
    acces: { type: 'page', libelle: 'Mener l’enquête' },
    documents: [
      {
        libelle: 'Document explicatif',
        chemin: 'README.md#bug-dans-la-matrice--document-explicatif',
      },
    ],
  },
  {
    dossier: null,
    nom: 'GreenSkill',
    porteur: 'Salvia Développement',
    resume:
      'Un skill d’éco-conception qui repère ce qui coûte trop cher dans le code du musée et mesure le gain de chaque correction.',
    acces: {
      type: 'hors-site',
      precision:
        'Ce n’est pas une page du musée : le skill est livré avec le code source du site, sur le dépôt public.',
    },
    documents: [
      { libelle: 'Le skill', chemin: 'specs/006-greenskill/greenskill-analyser', dossier: true },
      { libelle: 'Rendu', chemin: 'specs/006-greenskill/rendu.md' },
    ],
  },
];

/** Remplace `ADRESSE` par l'adresse du site, sans barre finale. */
export function avecAdresse(modele: string, origine: string): string {
  return modele.replaceAll('ADRESSE', origine.replace(/\/+$/, ''));
}
