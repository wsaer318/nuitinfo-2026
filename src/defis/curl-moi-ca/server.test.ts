import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire } from '../../core/index.ts';
import { creerApp } from '../../server/app.ts';
import brancher from './server.ts';

function app() {
  const musee = creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => 10 });
  return creerApp([{ nom: 'curl-moi-ca', brancher }], musee);
}
const CURL = { 'User-Agent': 'curl/8.4.0', Accept: '*/*' };
const NAVIGATEUR = { 'User-Agent': 'Mozilla/5.0', Accept: 'text/html,application/xhtml+xml' };

test('curl reçoit du texte sur la racine', async () => {
  const reponse = await (await app()).request('/', { headers: CURL });
  expect(reponse.status).toBe(200);
  expect(reponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(await reponse.text()).toContain('Commandes');
});

test('un navigateur ne reçoit pas la version terminal', async () => {
  const reponse = await (await app()).request('/', { headers: NAVIGATEUR });
  // Dans ce test, rien d'autre ne sert `/` : 404 prouve que le défi a laissé passer.
  expect(reponse.status).toBe(404);
  expect(reponse.headers.get('vary')).toContain('User-Agent');
});

test('curl reçoit les écrans des salles', async () => {
  const serveur = await app();
  const liste = await serveur.request('/salles', { headers: CURL });
  expect(liste.status).toBe(200);
  expect(await liste.text()).toContain('Les six salles');
  const une = await serveur.request('/salles/explorer', { headers: CURL });
  expect(une.status).toBe(200);
  expect(await une.text()).toContain('/souvenirs/onde-gravitationnelle-2015');
});

test('une salle inconnue répond 404 en texte à curl', async () => {
  const reponse = await (await app()).request('/salles/inconnue', { headers: CURL });
  expect(reponse.status).toBe(404);
  expect(reponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(await reponse.text()).toContain('Salle inconnue');
});

test('curl reçoit un souvenir, et 404 pour un souvenir inconnu', async () => {
  const serveur = await app();
  const connu = await serveur.request('/souvenirs/onde-gravitationnelle-2015', { headers: CURL });
  expect(connu.status).toBe(200);
  expect(await connu.text()).toContain('Archive :');
  const inconnu = await serveur.request('/souvenirs/inconnu', { headers: CURL });
  expect(inconnu.status).toBe(404);
  expect(inconnu.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(await inconnu.text()).toContain('Souvenir inconnu');
});

test('raviver depuis le terminal compte une visite que le web voit', async () => {
  const serveur = await app();
  const chemin = '/souvenirs/onde-gravitationnelle-2015/raviver';
  const ravivages = async () => {
    const memoire = await (await serveur.request('/api/memoire')).json();
    return memoire.souvenirs['onde-gravitationnelle-2015'].ravivages;
  };

  const premier = await serveur.request(chemin, { method: 'POST', headers: CURL });
  expect(premier.status).toBe(200);
  expect(await premier.text()).toContain('de nouveau net');
  expect(await ravivages()).toBe(1);

  const { visites } = await (await serveur.request('/api/visites')).json();
  expect(visites).toEqual([expect.objectContaining({ provenance: 'terminal' })]);

  const second = await serveur.request(chemin, { method: 'POST', headers: CURL });
  expect(second.status).toBe(200);
  expect(await second.text()).toContain('déjà net');
  expect(await ravivages()).toBe(1);
});

test('curl reçoit l’exposition éphémère, le navigateur passe son chemin', async () => {
  const serveur = await app();
  const texte = await serveur.request('/ephemere', { headers: CURL });
  expect(texte.status).toBe(200);
  expect(texte.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(await texte.text()).toContain("L'exposition éphémère");
  const page = await serveur.request('/ephemere', { headers: NAVIGATEUR });
  // Rien d'autre ne sert `/ephemere` dans ce test : 404 prouve que le défi a laissé passer.
  expect(page.status).toBe(404);
  expect(await page.text()).not.toContain('éphémère');
});

test('raviver un souvenir inconnu répond 404', async () => {
  const reponse = await (await app()).request('/souvenirs/inconnu/raviver', {
    method: 'POST',
    headers: CURL,
  });
  expect(reponse.status).toBe(404);
  expect(await reponse.text()).toContain('Souvenir inconnu');
});

test('un identifiant inconnu n’est jamais recopié dans la commande proposée', async () => {
  const reponse = await (await app()).request('/souvenirs/x;rm/raviver', {
    method: 'POST',
    headers: CURL,
  });
  expect(reponse.status).toBe(404);
  const texte = await reponse.text();
  expect(texte).not.toContain('x;rm');
  expect(texte).toContain('curl -sL http://localhost/salles');
});

test('trop de ravivages dans la minute répond 429', async () => {
  const serveur = await app();
  const raviver = (visiteur: number) =>
    serveur.request('/souvenirs/onde-gravitationnelle-2015/raviver', {
      method: 'POST',
      headers: { ...CURL, 'X-Forwarded-For': `visiteur-${visiteur}` },
    });
  // Le musée accepte 30 ravivages par minute, toutes sessions confondues.
  for (let i = 0; i < 30; i++) expect((await raviver(i)).status).toBe(200);
  const sature = await raviver(30);
  expect(sature.status).toBe(429);
  expect(await sature.text()).toContain('reprend son souffle');
});

test('un navigateur ne reçoit pas le texte d’une salle inconnue', async () => {
  const reponse = await (await app()).request('/salles/inconnue', { headers: NAVIGATEUR });
  // Rien d'autre ne sert `/salles/:id` dans ce test : 404 prouve que le défi a laissé passer.
  expect(reponse.status).toBe(404);
  expect(await reponse.text()).not.toContain('Salle inconnue');
});

test('un GET sur raviver donne au terminal la commande avec -X POST', async () => {
  const serveur = await app();
  const reponse = await serveur.request('/souvenirs/onde-gravitationnelle-2015/raviver', {
    headers: CURL,
  });
  expect(reponse.status).toBe(405);
  expect(reponse.headers.get('content-type')).toBe('text/plain; charset=utf-8');
  expect(reponse.headers.get('allow')).toBe('POST');
  expect(await reponse.text()).toContain(
    'curl -sL -X POST http://localhost/souvenirs/onde-gravitationnelle-2015/raviver',
  );
  const memoire = (await (await serveur.request('/api/memoire')).json()) as {
    souvenirs: Record<string, { ravivages: number }>;
  };
  expect(memoire.souvenirs['onde-gravitationnelle-2015']?.ravivages).toBe(0);
});

test('un GET sur raviver d’un souvenir inconnu ne recopie pas l’identifiant', async () => {
  const reponse = await (await app()).request('/souvenirs/x;rm/raviver', { headers: CURL });
  expect(reponse.status).toBe(404);
  expect(await reponse.text()).not.toContain('x;rm');
});

test('un navigateur ne reçoit pas la réponse du terminal sur raviver', async () => {
  const reponse = await (await app()).request('/souvenirs/onde-gravitationnelle-2015/raviver', {
    headers: NAVIGATEUR,
  });
  expect(await reponse.text()).not.toContain('requête POST');
});
