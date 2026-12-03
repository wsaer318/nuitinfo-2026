import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire, type Musee, SALLES } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import brancher, { INSTRUCTIONS, NOM_SERVEUR, RECHERCHE_VIDE, SOUVENIR_INCONNU } from './server.ts';

function nouveauMusee(): Musee {
  return creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
}

const ENTETES = {
  'Content-Type': 'application/json',
  Accept: 'application/json, text/event-stream',
  'Mcp-Protocol-Version': '2025-06-18',
};

interface ReponseRpc {
  result?: Record<string, unknown>;
  error?: { code: number; message: string };
}

async function appeler(corps: unknown, musee = nouveauMusee()): Promise<Response> {
  const app = await creerApp([{ nom: 'ia-qu-a-demander', brancher }], musee);
  return app.request('/mcp', { method: 'POST', headers: ENTETES, body: JSON.stringify(corps) });
}

/** Lit une réponse JSON-RPC, qu'elle arrive en JSON ou dans un flux SSE. */
async function lire(reponse: Response): Promise<ReponseRpc> {
  const texte = await reponse.text();
  if (!reponse.headers.get('content-type')?.includes('text/event-stream')) return JSON.parse(texte);
  const donnees = texte
    .split('\n')
    .filter((ligne) => ligne.startsWith('data:'))
    .map((ligne) => ligne.slice(5).trim());
  return JSON.parse(donnees.at(-1) ?? '{}');
}

interface ResultatOutil {
  content: { type: string; text: string }[];
  structuredContent?: Record<string, unknown>;
  isError?: boolean;
}

async function outil(
  name: string,
  args: Record<string, unknown>,
  musee = nouveauMusee(),
): Promise<ResultatOutil> {
  const reponse = await appeler(
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name, arguments: args } },
    musee,
  );
  expect(reponse.status).toBe(200);
  const { result, error } = await lire(reponse);
  expect(error).toBeUndefined();
  return result as unknown as ResultatOutil;
}

test('initialize renvoie le nom du serveur et ses instructions', async () => {
  const reponse = await appeler({
    jsonrpc: '2.0',
    id: 1,
    method: 'initialize',
    params: {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'essai', version: '1.0.0' },
    },
  });
  expect(reponse.status).toBe(200);
  const { result } = await lire(reponse);
  expect(result?.serverInfo).toMatchObject({ name: NOM_SERVEUR });
  expect(result?.instructions).toBe(INSTRUCTIONS);
  expect(result?.capabilities).toMatchObject({ tools: {} });
});

test('tools/list renvoie les quatre outils de lecture avec leur schéma d’entrée', async () => {
  const { result } = await lire(await appeler({ jsonrpc: '2.0', id: 2, method: 'tools/list' }));
  const outils = result?.tools as {
    name: string;
    description: string;
    inputSchema: { type: string; properties: Record<string, unknown>; required?: string[] };
    annotations?: { readOnlyHint?: boolean };
  }[];
  expect(outils.map((o) => o.name).sort()).toEqual([
    'chercher_souvenirs',
    'lire_souvenir',
    'lister_salles',
    'souvenirs_menaces',
  ]);
  for (const o of outils) {
    expect(o.inputSchema.type).toBe('object');
    expect(o.description).toContain('Ne compte aucune visite');
    expect(o.annotations?.readOnlyHint).toBe(true);
  }
  const chercher = outils.find((o) => o.name === 'chercher_souvenirs');
  expect(chercher?.inputSchema.required).toEqual(['texte']);
  expect(Object.keys(chercher?.inputSchema.properties ?? {})).toEqual(['texte', 'salle', 'etat']);
});

test('lister_salles renvoie les six salles', async () => {
  const resultat = await outil('lister_salles', {});
  const salles = resultat.structuredContent?.salles as { id: string }[];
  expect(salles.map((s) => s.id)).toEqual(SALLES.map((s) => s.id));
  expect(JSON.parse(resultat.content[0]?.text ?? '{}')).toEqual(resultat.structuredContent);
});

test('chercher_souvenirs trouve les souvenirs qui parlent de l’espace', async () => {
  const resultat = await outil('chercher_souvenirs', { texte: 'espace' });
  const souvenirs = resultat.structuredContent?.souvenirs as { id: string }[];
  const ids = souvenirs.map((s) => s.id);
  expect(ids).toContain('expresso-espace-2015');
});

test('lire_souvenir renvoie la fiche, et une erreur claire pour un identifiant inconnu', async () => {
  const fiche = await outil('lire_souvenir', { id: 'expresso-espace-2015' });
  expect(fiche.structuredContent?.souvenir).toMatchObject({ id: 'expresso-espace-2015' });
  const inconnu = await outil('lire_souvenir', { id: 'nulle-part' });
  expect(inconnu.isError).toBe(true);
  // Une phrase fixe : l'entrée reçue n'est pas recopiée.
  expect(inconnu.content[0]?.text).toBe(SOUVENIR_INCONNU);
});

test('souvenirs_menaces respecte le nombre demandé et refuse un nombre hors bornes', async () => {
  const menaces = await outil('souvenirs_menaces', { nombre: 3 });
  expect(menaces.structuredContent?.souvenirs).toHaveLength(3);
  const tropGrand = await outil('souvenirs_menaces', { nombre: 50 });
  expect(tropGrand.isError).toBe(true);
  expect(tropGrand.content[0]?.text).toBe('nombre doit être compris entre 1 et 10.');
});

test('les arguments invalides reçoivent une erreur en français', async () => {
  const cas: [string, Record<string, unknown>, string][] = [
    ['souvenirs_menaces', { nombre: '3' }, 'nombre doit être un nombre entier.'],
    ['chercher_souvenirs', {}, 'Argument manquant : texte.'],
    ['chercher_souvenirs', { texte: 'x'.repeat(81) }, 'texte doit compter de 1 à 80 caractères.'],
    [
      'lire_souvenir',
      { id: 'Pas Un Id' },
      'id ne contient que des minuscules sans accent, des chiffres et des tirets.',
    ],
    ['lister_salles', { en_trop: 1 }, 'Argument non prévu. Arguments permis : aucun.'],
  ];
  for (const [nom, args, message] of cas) {
    const resultat = await outil(nom, args);
    expect(resultat.isError, nom).toBe(true);
    expect(resultat.content[0]?.text).toBe(message);
  }
});

test('une recherche faite seulement d’espaces est refusée', async () => {
  const resultat = await outil('chercher_souvenirs', { texte: '   ' });
  expect(resultat.isError).toBe(true);
  expect(resultat.content[0]?.text).toBe(RECHERCHE_VIDE);
});

test('aucun outil de lecture ne compte de visite', async () => {
  const musee = nouveauMusee();
  await outil('lister_salles', {}, musee);
  await outil('chercher_souvenirs', { texte: 'espace' }, musee);
  await outil('lire_souvenir', { id: 'expresso-espace-2015' }, musee);
  await outil('souvenirs_menaces', { nombre: 5 }, musee);
  expect(musee.visites()).toEqual([]);
});
