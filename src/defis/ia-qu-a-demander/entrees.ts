/**
 * Vérification des arguments des outils, avec des messages en français.
 *
 * Les schémas sont ceux que `tools/list` annonce aux clients ; ce module les
 * applique à la lettre, pour le petit sous-ensemble de JSON Schema qu'ils
 * utilisent. Un message ne recopie jamais la valeur reçue : un argument ne
 * peut donc pas glisser de texte dans la réponse.
 */

export interface SchemaChaine {
  type: 'string';
  minLength: number;
  maxLength: number;
  pattern?: string;
  enum?: readonly string[];
  description: string;
}

export interface SchemaEntier {
  type: 'integer';
  minimum: number;
  maximum: number;
  description: string;
}

export interface SchemaBooleen {
  type: 'boolean';
  description: string;
}

export type SchemaChamp = SchemaChaine | SchemaEntier | SchemaBooleen;

export interface SchemaArguments {
  type: 'object';
  properties: Record<string, SchemaChamp>;
  required: string[];
  additionalProperties: false;
}

export type Verification<T> = { ok: true; valeur: T } | { ok: false; message: string };

const CONTROLE = /\p{Cc}/u;

function verifierChamp(nom: string, schema: SchemaChamp, valeur: unknown): string | undefined {
  switch (schema.type) {
    case 'boolean':
      return typeof valeur === 'boolean' ? undefined : `${nom} doit valoir true ou false.`;
    case 'integer':
      if (typeof valeur !== 'number' || !Number.isInteger(valeur)) {
        return `${nom} doit être un nombre entier.`;
      }
      if (valeur < schema.minimum || valeur > schema.maximum) {
        return `${nom} doit être compris entre ${schema.minimum} et ${schema.maximum}.`;
      }
      return undefined;
    case 'string': {
      if (typeof valeur !== 'string') return `${nom} doit être une chaîne de caractères.`;
      const longueur = [...valeur].length;
      if (longueur < schema.minLength || longueur > schema.maxLength) {
        return `${nom} doit compter de ${schema.minLength} à ${schema.maxLength} caractères.`;
      }
      if (CONTROLE.test(valeur)) return `${nom} ne doit contenir aucun caractère de contrôle.`;
      if (schema.enum && !schema.enum.includes(valeur)) {
        return `${nom} doit valoir l'une de ces valeurs : ${schema.enum.join(', ')}.`;
      }
      if (schema.pattern && !new RegExp(schema.pattern, 'u').test(valeur)) {
        return `${nom} ne contient que des minuscules sans accent, des chiffres et des tirets.`;
      }
      return undefined;
    }
  }
}

/** Vérifie `valeur` contre `schema` ; s'arrête au premier défaut trouvé. */
export function verifier<T>(schema: SchemaArguments, valeur: unknown): Verification<T> {
  const brut = valeur ?? {};
  if (typeof brut !== 'object' || Array.isArray(brut)) {
    return { ok: false, message: 'Les arguments doivent former un objet JSON.' };
  }
  const permis = Object.keys(schema.properties);
  const cles = Object.keys(brut);
  if (cles.some((cle) => !Object.hasOwn(schema.properties, cle))) {
    const liste = permis.length > 0 ? permis.join(', ') : 'aucun';
    return { ok: false, message: `Argument non prévu. Arguments permis : ${liste}.` };
  }
  for (const nom of schema.required) {
    if (!cles.includes(nom)) return { ok: false, message: `Argument manquant : ${nom}.` };
  }
  for (const nom of cles) {
    const champ = schema.properties[nom];
    const defaut = champ && verifierChamp(nom, champ, (brut as Record<string, unknown>)[nom]);
    if (defaut) return { ok: false, message: defaut };
  }
  return { ok: true, valeur: brut as T };
}
