import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire, type Musee, SALLES } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import { RAVIVAGE_INCONNU } from './outils.ts';
import brancher, {
  AVERTISSEMENT,
  INSTRUCTIONS,
  NOM_SERVEUR,
  RECHERCHE_VIDE,
  SOUVENIR_INCONNU,
} from './server.ts';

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

/** Ce que voit le serveur d'une connexion : ses en-têtes et son adresse. */
interface Connexion {
  entetes?: Record<string, string>;
  adresse?: string;
}

async function appeler(
  corps: unknown,
  musee = nouveauMusee(),
  { entetes = {}, adresse }: Connexion = {},
): Promise<Response> {
  const app = await creerApp([{ nom: 'ia-qu-a-demander', brancher }], musee);
  // Ce que @hono/node-server fournit au serveur : la connexion et son adresse.
  const env =
    adresse === undefined ? undefined : { incoming: { socket: { remoteAddress: adresse } } };
  return app.request(
    '/mcp',
    { method: 'POST', headers: { ...ENTETES, ...entetes }, body: JSON.stringify(corps) },
    env,
  );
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
  connexion: Connexion = {},
): Promise<ResultatOutil> {
  const reponse = await appeler(
    { jsonrpc: '2.0', id: 3, method: 'tools/call', params: { name, arguments: args } },
    musee,
    connexion,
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

test('tools/list renvoie les quatre outils de lecture et celui qui ravive', async () => {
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
    'raviver_souvenir',
    'souvenirs_menaces',
  ]);
  for (const o of outils.filter((o) => o.name !== 'raviver_souvenir')) {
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
  const [premiere, ...json] = (resultat.content[0]?.text ?? '').split('\n');
  expect(premiere).toBe(AVERTISSEMENT);
  expect({ avertissement: AVERTISSEMENT, ...JSON.parse(json.join('\n')) }).toEqual(
    resultat.structuredContent,
  );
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

const ID = 'expresso-espace-2015';

test('raviver_souvenir sans confirmation ne compte aucune visite', async () => {
  const musee = nouveauMusee();
  const sans = await outil('raviver_souvenir', { id: ID }, musee);
  expect(sans.isError).toBeUndefined();
  expect(sans.structuredContent).toMatchObject({ resultat: 'a-confirmer' });
  expect(sans.content[0]?.text).toContain('confirmer: true');
  const faux = await outil('raviver_souvenir', { id: ID, confirmer: false }, musee);
  expect(faux.structuredContent).toMatchObject({ resultat: 'a-confirmer' });
  expect(musee.visites()).toEqual([]);
});

test('raviver_souvenir confirmé compte une visite de provenance assistant', async () => {
  const musee = nouveauMusee();
  const avec = await outil('raviver_souvenir', { id: ID, confirmer: true }, musee);
  expect(avec.structuredContent).toMatchObject({ resultat: 'accepte', visite: 'v1', ravivages: 1 });
  expect(musee.visites()).toEqual([{ id: 'v1', souvenir: ID, quand: 10, provenance: 'assistant' }]);
});

test('le même assistant deux fois de suite : repete, compteur inchangé', async () => {
  const musee = nouveauMusee();
  const claude = { adresse: '203.0.113.7' };
  await outil('raviver_souvenir', { id: ID, confirmer: true }, musee, claude);
  const encore = await outil('raviver_souvenir', { id: ID, confirmer: true }, musee, claude);
  expect(encore.structuredContent).toMatchObject({ resultat: 'repete', ravivages: 1 });
  expect(musee.etat(ID)?.ravivages).toBe(1);
  // Un autre assistant, depuis une autre adresse, compte de nouveau.
  const autre = await outil('raviver_souvenir', { id: ID, confirmer: true }, musee, {
    adresse: '198.51.100.4',
  });
  expect(autre.structuredContent).toMatchObject({ resultat: 'accepte', ravivages: 2 });
});

test('changer de User-Agent ou de Mcp-Session-Id ne fait pas un nouveau visiteur', async () => {
  const musee = nouveauMusee();
  const adresse = '203.0.113.50';
  const demande = { id: ID, confirmer: true };
  const premier = await outil('raviver_souvenir', demande, musee, {
    adresse,
    entetes: { 'User-Agent': 'a' },
  });
  expect(premier.structuredContent).toMatchObject({ resultat: 'accepte', ravivages: 1 });
  const deguisements: Record<string, string>[] = [
    { 'User-Agent': 'b' },
    { 'Mcp-Session-Id': 'session-neuve' },
    { 'User-Agent': 'c', 'Mcp-Session-Id': 'encore-une', 'X-Session': 'autre' },
  ];
  for (const entetes of deguisements) {
    const encore = await outil('raviver_souvenir', demande, musee, { adresse, entetes });
    expect(encore.structuredContent).toMatchObject({ resultat: 'repete', ravivages: 1 });
  }
  expect(musee.visites(ID)).toHaveLength(1);
  expect(musee.etat(ID)?.ravivages).toBe(1);
});

test('la session vient de la connexion : un argument « session » est refusé', async () => {
  const musee = nouveauMusee();
  const ruse = await outil('raviver_souvenir', { id: ID, confirmer: true, session: 'x' }, musee);
  expect(ruse.isError).toBe(true);
  expect(musee.visites()).toEqual([]);
});

test('raviver_souvenir sur un identifiant inconnu renvoie une erreur claire', async () => {
  const musee = nouveauMusee();
  const inconnu = await outil('raviver_souvenir', { id: 'nulle-part', confirmer: true }, musee);
  expect(inconnu.isError).toBe(true);
  expect(inconnu.structuredContent).toMatchObject({ resultat: 'inconnu' });
  expect(inconnu.content[0]?.text).toBe(RAVIVAGE_INCONNU);
  expect(musee.visites()).toEqual([]);
});
