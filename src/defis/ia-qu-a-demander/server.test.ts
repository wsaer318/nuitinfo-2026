import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import brancher, { INSTRUCTIONS, NOM_SERVEUR } from './server.ts';

function app() {
  const musee = creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
  return creerApp([{ nom: 'ia-qu-a-demander', brancher }], musee);
}

const ENTETES = {
  'Content-Type': 'application/json',
  Accept: 'application/json, text/event-stream',
};

async function appeler(corps: unknown, entetes: Record<string, string> = {}): Promise<Response> {
  return (await app()).request('/mcp', {
    method: 'POST',
    headers: { ...ENTETES, ...entetes },
    body: JSON.stringify(corps),
  });
}

/** Lit une réponse JSON-RPC, qu'elle arrive en JSON ou dans un flux SSE. */
async function lire(reponse: Response): Promise<{ result?: Record<string, unknown> }> {
  const texte = await reponse.text();
  if (!reponse.headers.get('content-type')?.includes('text/event-stream')) return JSON.parse(texte);
  const donnees = texte
    .split('\n')
    .filter((ligne) => ligne.startsWith('data:'))
    .map((ligne) => ligne.slice(5).trim());
  return JSON.parse(donnees.at(-1) ?? '{}');
}

const INITIALISER = {
  jsonrpc: '2.0',
  id: 1,
  method: 'initialize',
  params: {
    protocolVersion: '2025-06-18',
    capabilities: {},
    clientInfo: { name: 'essai', version: '1.0.0' },
  },
};

test('initialize renvoie le nom du serveur et ses instructions', async () => {
  const reponse = await appeler(INITIALISER);
  expect(reponse.status).toBe(200);
  const { result } = await lire(reponse);
  expect(result?.serverInfo).toMatchObject({ name: NOM_SERVEUR });
  expect(result?.instructions).toBe(INSTRUCTIONS);
  expect(result?.capabilities).toMatchObject({ tools: {} });
});

test('tools/list répond sans session préalable', async () => {
  const reponse = await appeler(
    { jsonrpc: '2.0', id: 2, method: 'tools/list' },
    { 'Mcp-Protocol-Version': '2025-06-18' },
  );
  expect(reponse.status).toBe(200);
  const { result } = await lire(reponse);
  expect(result?.tools).toEqual([]);
});
