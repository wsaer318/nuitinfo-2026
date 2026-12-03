// Démarre le vrai serveur, comme en production, et vérifie qu'il sert le site.
// Les tests appellent l'application en mémoire ; ce script vérifie ce que Node
// exécute réellement, avec l'interface compilée. Lancé par `npm run check`.
import { spawn } from 'node:child_process';
import { once } from 'node:events';

const DELAI_MS = 20_000;

const serveur = spawn(process.execPath, ['src/server/main.ts'], {
  env: { ...process.env, PORT: '0', DEFIS_STRICTS: '1' },
  stdio: ['ignore', 'pipe', 'pipe'],
});
const arret = once(serveur, 'exit');

let sortie = '';
serveur.stdout.on('data', (d) => {
  sortie += d;
});
serveur.stderr.on('data', (d) => {
  sortie += d;
});

/** Attend que le serveur annonce son adresse. Échoue s'il s'arrête ou tarde trop. */
function attendreAdresse(): Promise<string> {
  return new Promise((resolve, reject) => {
    const minuterie = setTimeout(
      () => reject(new Error(`le serveur n'a pas démarré en ${DELAI_MS / 1000} s`)),
      DELAI_MS,
    );
    serveur.once('exit', (code) => {
      clearTimeout(minuterie);
      reject(new Error(`le serveur s'est arrêté (code ${code})`));
    });
    serveur.stdout.on('data', () => {
      const adresse = sortie.match(/http:\/\/localhost:\d+/)?.[0];
      if (adresse) {
        clearTimeout(minuterie);
        resolve(adresse);
      }
    });
  });
}

async function lire(base: string, chemin: string, attendu: string): Promise<string> {
  const reponse = await fetch(base + chemin, {
    headers: { connection: 'close', accept: 'text/html' },
  });
  const corps = await reponse.text();
  if (reponse.status !== 200 || !corps.includes(attendu)) {
    throw new Error(`${chemin} ne répond pas comme attendu (statut ${reponse.status})`);
  }
  return corps;
}

let echec: string | null = null;
try {
  const base = await attendreAdresse();
  const accueil = await lire(base, '/', 'id="racine"');
  await lire(base, '/une/adresse/profonde', 'id="racine"');
  const script = accueil.match(/src="(\/assets\/[^"]+\.js)"/)?.[1];
  if (!script) throw new Error("la page d'accueil ne référence aucun script compilé");
  await lire(base, script, '');
  await lire(base, '/api/etat', '"defis"');
  console.log(`Fumée : le serveur sert le site et l'API (${base}).`);
} catch (erreur) {
  echec = erreur instanceof Error ? erreur.message : String(erreur);
}

// On arrête le serveur et on attend sa fin avant de rendre la main : sous
// Windows, quitter pendant sa fermeture fait planter Node.
if (serveur.exitCode === null) serveur.kill();
await arret;

if (echec) {
  console.error(`Fumée : ${echec}.`);
  if (sortie) console.error(`--- sortie du serveur ---\n${sortie}`);
  process.exitCode = 1;
}
