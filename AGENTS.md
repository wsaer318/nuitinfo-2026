# Consignes du dépôt

Projet de la Nuit de l'Info 2026 : un site web répondant au sujet national, plus cinq défis au
maximum. Les principes non négociables sont dans `.specify/memory/constitution.md` ; lis-les
avant de planifier.

## Commandes

| Commande | Effet |
|---|---|
| `npm run dev` | Serveur (port 3000) et interface (port 5173) avec rechargement |
| `npm run prod` | Compile puis sert tout sur le port 3000, comme en ligne |
| `npm run check` | Lint, types, tests, build, puis démarrage réel du serveur : doit passer avant toute demande de fusion vers `dev` |
| `npm run promouvoir` | Depuis `dev` propre : relance `check`, avance `main` sur ce commit, pousse si un dépôt distant existe |
| `npm run format` | Corrige la mise en forme et les erreurs de lint réparables |
| `npm run defi -- <nom>` | Crée `src/defis/<nom>/` à partir du modèle |
| `npm start` | Sert l'API et l'interface compilée, comme en production |
| `npm run outils` | Dans une copie neuve : recrée le bac à sable et réinstalle Spec Kit |

## Branches

| Branche | Rôle | Ce qui y entre |
|---|---|---|
| `main` | Ce qui est en ligne | Uniquement `dev`, par avance rapide, après vérification dans le navigateur |
| `dev` | Intégration | Les branches de ticket, par demande de fusion relue, quand `npm run check` passe |
| `<n>-<nom>-<étape>` | Un ticket (sujet ou défi) | Le travail d'un seul ticket ; son nom et sa branche de départ sont écrits dans le ticket |

Ne valide jamais directement sur `main` ni sur `dev`. Ce qui reste sur `dev` à 08h01 n'est pas rendu.

## Tickets et relecture

- Le travail est découpé en tickets de 30 à 60 minutes, rangés par lots sur le
  [tableau de suivi](https://github.com/users/wsaer318/projects/4) : À faire, En cours, En cours
  de revue, Terminé. Le ticket n° 1 du dépôt décrit la marche à suivre.
- Un ticket = une branche = une demande de fusion (pull request) vers `dev`.
- `wsaer318` relit chaque demande et lui seul fusionne, par un commit de fusion (ni « squash », ni
  « rebase »). Personne d'autre ne fusionne, ne pousse sur `dev`, ni ne ferme un ticket.
- Un assistant traite **un seul ticket à la fois**, celui qu'on lui donne. Il ne modifie que les
  fichiers que ce ticket liste, n'installe aucune bibliothèque sans l'accord de `wsaer318`, et ne
  change pas un test pour le faire passer. S'il lui faut autre chose, il s'arrête et le dit.

## Où va quoi

| Dossier | Contenu |
|---|---|
| `src/core/` | Données et règles du sujet. N'importe ni `hono`, ni `react`, ni le reste de `src/` |
| `src/server/` | Serveur Hono : routes du sujet sous `/api` |
| `src/web/` | Interface React |
| `src/defis/<nom>/` | Tout le code d'un défi : `web.tsx`, `server.ts`, et ses fichiers |
| `specs/<n>-<nom>/` | Spécification, plan, tâches et `rendu.md` (Spec Kit) |
| `docs/` | `SUJET.md`, `UNIVERS.md` et `DEFIS.md` |
| `data/` | Jeux de données du sujet |
| `public/` | Ressources servies par le site, inscrites dans `public/SOURCES.md` |

## Ce que git suit, et ce qui reste sur ton poste

Git suit ce qu'il faut pour construire, lancer et comprendre le site. Ce qui sert à le fabriquer
reste local et n'est jamais validé :

| Dossier ignoré | Contenu |
|---|---|
| `bac_a_sable/missions/` | Fils de mission des agents, avec `consignes/` et `retours/` |
| `bac_a_sable/essais/` | Code jetable pour essayer une approche |
| `bac_a_sable/kits/` | Fichiers fournis par les défis |
| `rendus/` | Captures, PDF et vidéos déposés auprès des jurys |
| `.specify/` et `.claude/skills/` | Outillage Spec Kit, sauf la constitution, qui est suivie |

- Le code du site n'importe rien de `bac_a_sable/` : le lint le refuse.
- Un fichier ignoré n'est ni sauvegardé ni partagé. Ce qui mérite d'être gardé en sort : un
  essai concluant devient du code dans `src/`, une décision va dans la spécification.
- Rien ne s'écrit à la racine de `bac_a_sable/` : chaque fichier va dans un des trois dossiers.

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
  ports : `PORT` pour le serveur, `PORT_WEB` pour l'interface. Si les skills `/speckit-*`
  manquent dans une copie neuve, lance `npm run outils`.

## Échéances de la Nuit

| Heure | Étape |
|---|---|
| 16h39 | Lire le sujet, relever les éléments attendus et les lots des défis. Pas de code. |
| 17h30 | Fixer le concept dans `docs/SUJET.md` et spécifier le sujet. |
| avant 21h30 | Inscrire l'équipe à cinq défis au plus. |
| 05h00 | Plus de nouveau défi. |
| 06h30 | Corrections seulement. |
| 07h00 | Dernière promotion de `dev` vers `main`, puis déposer les rendus. |
| 08h01 | Fin : le site doit être en ligne. |

## Suivi

- `docs/SUJET.md` : le sujet national et le concept retenu.
- `docs/DEFIS.md` : les défis retenus, leur responsable, leur état ; et la grille des 28 défis.
- Une tâche est finie quand `npm run check` passe, que le résultat a été vu dans le navigateur et
  que `wsaer318` a fusionné sa demande dans `dev`.
