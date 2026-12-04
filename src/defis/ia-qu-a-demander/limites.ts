/**
 * Ce qui protège le point d'entrée `/mcp` avant même le protocole : l'hôte et
 * l'origine de la requête, le nombre de requêtes par connexion, la taille du corps.
 */

/** Requêtes permises par connexion et par minute. */
export const DEBIT_MAX = 60;
export const FENETRE_MS = 60 * 1000;
/** Taille maximale d'un corps de requête, en octets. Un appel d'outil en fait quelques centaines. */
export const CORPS_MAX = 16 * 1024;

/** Toujours permis, sur n'importe quel port : le poste de la personne. */
export const HOTES_LOCAUX: readonly string[] = ['localhost', '127.0.0.1', '[::1]'];

/**
 * Les hôtes de confiance : les hôtes locaux, plus ceux de la configuration
 * (`HOTES_MCP` : noms d'hôte séparés par des virgules, sans schéma ni port,
 * par exemple `remanence.example`). Le port n'est jamais comparé.
 */
export function hotesDeConfiance(configuration: string | undefined): ReadonlySet<string> {
  const ajoutes = (configuration ?? '')
    .split(',')
    .map((hote) => hote.trim().toLowerCase())
    .filter(Boolean);
  return new Set([...HOTES_LOCAUX, ...ajoutes]);
}

/** Le nom d'hôte d'un en-tête `Host` (« site.example:443 » donne « site.example »). */
function nomDHote(hote: string): string | undefined {
  try {
    return new URL(`http://${hote}`).hostname;
  } catch {
    return undefined;
  }
}

/**
 * Règle de la spécification MCP pour le transport HTTP, contre le « DNS
 * rebinding » : l'hôte demandé doit être de confiance, et l'en-tête `Origin`,
 * s'il est présent, aussi. Comparer `Origin` à `Host` ne suffirait pas : une
 * page piégée envoie un `Host` et une `Origin` concordants, tous deux à elle.
 */
export function verifierProvenance(
  demande: { hote: string | undefined; origine: string | undefined },
  permis: ReadonlySet<string>,
): 'ok' | 'hote' | 'origine' {
  const hote = demande.hote === undefined ? undefined : nomDHote(demande.hote);
  if (hote === undefined || !permis.has(hote)) return 'hote';
  if (demande.origine === undefined) return 'ok';
  let url: URL;
  try {
    url = new URL(demande.origine);
  } catch {
    return 'origine';
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return 'origine';
  return permis.has(url.hostname) ? 'ok' : 'origine';
}

export interface Limiteur {
  /** Compte une requête de `cle` ; `false` si elle dépasse le plafond. */
  accepter(cle: string): boolean;
}

/** Fenêtre glissante : au plus `max` requêtes par clé sur `fenetreMs`. */
export function creerLimiteur(options: {
  max: number;
  fenetreMs: number;
  horloge?: () => number;
}): Limiteur {
  const horloge = options.horloge ?? Date.now;
  const traces = new Map<string, number[]>();
  return {
    accepter(cle) {
      const maintenant = horloge();
      const recentes = (traces.get(cle) ?? []).filter((t) => maintenant - t < options.fenetreMs);
      // Ne garde pas en mémoire les connexions silencieuses depuis une fenêtre.
      if (traces.size > 10_000) {
        for (const [autre, temps] of traces) {
          if (temps.every((t) => maintenant - t >= options.fenetreMs)) traces.delete(autre);
        }
      }
      if (recentes.length >= options.max) {
        traces.set(cle, recentes);
        return false;
      }
      recentes.push(maintenant);
      traces.set(cle, recentes);
      return true;
    },
  };
}

/** Une erreur JSON-RPC sans identifiant, pour un refus avant le protocole. */
export function refus(message: string): { jsonrpc: '2.0'; id: null; error: object } {
  return { jsonrpc: '2.0', id: null, error: { code: -32000, message } };
}
