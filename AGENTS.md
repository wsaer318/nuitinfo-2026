# Consignes du dépôt

Projet de la Nuit de l'Info 2026 : un site web répondant au sujet national, plus cinq défis au
maximum. Les principes non négociables sont dans `.specify/memory/constitution.md` ; lis-les
avant de planifier.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur (port 3000) et interface (port 5173) avec rechargement |
| `npm run prod` | Compile puis sert tout sur le port 3000, comme en ligne |
| `npm run check` | Lint, types, tests, build, puis démarrage réel du serveur : doit passer avant toute fusion dans `dev` |
| `npm run promouvoir` | Depuis `dev` propre : relance `check`, avance `main` sur ce commit, pousse si un dépôt distant existe |
| `npm run format` | Corrige la mise en forme et les erreurs de lint réparables |
| `npm run defi -- <nom>` | Crée `src/defis/<nom>/` à partir du modèle |
| `npm start` | Sert l'API et l'interface compilée, comme en production |

## Branches

| Branche | Rôle | Ce qui y entre |
|---|---|---|
| `main` | Ce qui est en ligne | Uniquement `dev`, par avance rapide, après vérification dans le navigateur |
| `dev` | Intégration | Les branches de spécification, quand `npm run check` passe |
| `<n>-<nom>` | Une spécification (sujet ou défi) | Le travail en cours ; créée depuis `dev` par Spec Kit |

Ne valide jamais directement sur `main`. Ce qui reste sur `dev` à 08h01 n'est pas rendu.

## Où va quoi

| Dossier | Contenu |
|---|---|
| `src/core/` | Données et règles du sujet. N'importe ni `hono`, ni `react`, ni le reste de `src/` |
| `src/server/` | Serveur Hono : routes du sujet sous `/api` |
| `src/web/` | Interface React |
| `src/defis/<nom>/` | Tout le code d'un défi : `web.tsx`, `server.ts`, et ses fichiers |
| `specs/<n>-<nom>/` | Spécification, plan, tâches et `rendu.md` (Spec Kit) |
| `data/` | Jeux de données du sujet |
| `public/` | Ressources servies par le site, inscrites dans `public/SOURCES.md` |
| `rendus/` | Captures, PDF et vidéos déposés auprès des jurys |

## Règles à respecter en écrivant du code

- Un défi « module autonome » ne modifie aucun fichier hors de `src/defis/<nom>/` et de
  `specs/<n>-<nom>/`. S'il faut toucher un fichier partagé (`src/core`, l'accueil, le Dockerfile),
  c'est un changement transversal : la spécification liste ces fichiers et une seule personne
  les modifie.
- Un défi n'importe rien d'un autre défi. Ce qui est commun va dans `src/core`.
- Une bibliothèque utilisée par le site en ligne s'installe dans `dependencies`, pas dans
  `devDependencies` : l'image Docker n'embarque pas ces dernières.
- Le code du serveur n'utilise ni `document` ni `window`, et n'importe aucun fichier `.tsx`.
- Les imports portent leur extension : `./app.ts`, `./App.tsx`. Node exécute le serveur sans
  compilation.
- Pas d'`enum` ni de propriétés déclarées dans les paramètres d'un constructeur.
- Aucune ressource chargée depuis un autre site (polices, scripts, images, mesure d'audience).
- Une règle ajoutée dans `src/core` arrive avec son test. Une route ajoutée au serveur aussi.
- Après avoir créé un défi ou son `server.ts`, relance `npm run dev`.
- En développement, Vite sert tout sauf `/api`. Un défi qui change la réponse de `/` (version
  texte pour `curl`) ou qui installe un service worker se teste avec `npm run prod`, sur le
  port 3000.
- Deux sessions en parallèle travaillent chacune dans sa copie de travail (worktree), avec ses
  ports : `PORT` pour le serveur, `PORT_WEB` pour l'interface.

## Suivi

- `SUJET.md` : le sujet national et le concept retenu.
- `DEFIS.md` : les défis retenus, leur responsable, leur état ; et la grille des 28 défis.
- Une tâche est finie quand `npm run check` passe et que le résultat a été vu dans le navigateur.
