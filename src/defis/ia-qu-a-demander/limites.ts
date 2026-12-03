/**
 * Ce qui protège le point d'entrée `/mcp` avant même le protocole : l'origine
 * de la requête, le nombre de requêtes par connexion, la taille du corps.
 */

/** Requêtes permises par connexion et par minute. */
export const DEBIT_MAX = 60;
export const FENETRE_MS = 60 * 1000;
/** Taille maximale d'un corps de requête, en octets. Un appel d'outil en fait quelques centaines. */
export const CORPS_MAX = 16 * 1024;

const LOCALES = new Set(['localhost', '127.0.0.1', '[::1]']);

/**
 * Règle de la spécification MCP pour le transport HTTP : si l'en-tête
 * `Origin` est présent et n'est pas permis, le serveur répond 403. Sont
 * permis l'absence d'en-tête (clients hors navigateur), le site lui-même
 * (même hôte que la requête) et les adresses locales.
 */
export function originePermise(origine: string | undefined, hote: string | undefined): boolean {
  if (origine === undefined) return true;
  let url: URL;
  try {
    url = new URL(origine);
  } catch {
    return false;
  }
  if (url.protocol !== 'http:' && url.protocol !== 'https:') return false;
  if (LOCALES.has(url.hostname)) return true;
  return hote !== undefined && url.host === hote.toLowerCase();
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
