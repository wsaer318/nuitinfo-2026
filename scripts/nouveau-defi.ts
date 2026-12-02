// Crée le dossier de code d'un défi à partir du modèle.
// Usage : npm run defi -- <nom>      (exemple : npm run defi -- curl-moi-ca)
import { cpSync, existsSync } from 'node:fs';

const nom = process.argv[2];

if (!nom || !/^[a-z0-9]+(-[a-z0-9]+)*$/.test(nom)) {
  console.error('Usage : npm run defi -- <nom>   (minuscules, chiffres et tirets)');
  process.exit(1);
}

const modele = new URL('../src/defis/_modele/', import.meta.url);
const cible = new URL(`../src/defis/${nom}/`, import.meta.url);

if (existsSync(cible)) {
  console.error(`Le défi « ${nom} » existe déjà : src/defis/${nom}/`);
  process.exit(1);
}

cpSync(modele, cible, { recursive: true });

console.log(`Défi créé : src/defis/${nom}/`);
console.log("  web.tsx    page et widget du défi (supprime-le si le défi n'a pas d'interface)");
console.log("  server.ts  routes du défi (supprime-le si le défi n'a pas de serveur)");
console.log('Relance « npm run dev » pour que le serveur le prenne en compte.');
