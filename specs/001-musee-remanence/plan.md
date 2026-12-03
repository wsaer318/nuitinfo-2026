# Implementation Plan: Rémanence, le musée des réussites de l'Humanité

**Branch**: `001-musee-remanence` | **Date**: 2026-12-03 | **Spec**: [spec.md](spec.md)

**Input**: Feature specification from `/specs/001-musee-remanence/spec.md`

## Summary

Un musée dont chaque souvenir est un trait de lumière. Le cœur porte le catalogue, les points de
chaque trait, la règle de netteté et la décision d'accepter un ravivage. Le serveur tient la
mémoire commune (heure du dernier ravivage et visites comptées) dans un journal sur disque.
L'interface lit le catalogue directement dans le cœur et la mémoire par l'API ; elle affiche les
mêmes souvenirs en pages (traits en SVG) et, à la demande, en 3D avec three.js. Les défis
reçoivent le même objet « musée » que les routes du sujet.

## Technical Context

**Language/Version**: TypeScript 7.0.2, Node 24 (serveur exécuté sans compilation)

**Primary Dependencies**: hono 4.13.23, react 19.3.1, react-router 8.5.3, vite 8.4.1 ; à
ajouter : `three` 0.187.0 dans `dependencies`, `@types/three` 0.187.0 dans `devDependencies`

**Storage**: un journal en ajout seul, `visites.jsonl`, dans le dossier `DOSSIER_DONNEES` (par
défaut `donnees/`, ignoré par git). Relu au démarrage.

**Testing**: Vitest pour le cœur et les routes ; `npm run check` (lint, types, tests, build,
démarrage réel) ; l'interface et la 3D se vérifient dans le navigateur.

**Target Platform**: un processus Node 24 ou un conteneur Docker ; navigateurs récents sur
ordinateur et téléphone ; repli complet sans WebGL.

**Project Type**: application web, un seul paquet (`src/core`, `src/server`, `src/web`).

**Performance Goals**: seuil affiché en moins de 3 s en « 4G lente », sans three.js dans le lot
initial ; visite 3D à 30 images par seconde au moins, sinon descente d'un niveau en moins de 5 s.

**Constraints**: aucune ressource tierce ; aucune donnée personnelle ; tout le contenu lisible si
l'API ne répond pas ; syntaxe effaçable et imports avec extension côté serveur.

**Scale/Scope**: 30 souvenirs, 6 salles, une dizaine de pages, une scène 3D ; quelques dizaines
de visiteurs sur une semaine.

## Constitution Check

*GATE: Must pass before Phase 0 research. Re-check after Phase 1 design.*

| Principe | Conformité |
|---|---|
| I. Un site en ligne à tout moment | La tranche T1 est promue seule. Chaque palier passe `npm run check`, est vu dans le navigateur, puis `dev` est promue. Le site reste lisible si la mémoire est indisponible. |
| II. Le cœur ne connaît pas l'affichage | Catalogue, traits, netteté, décision de ravivage, classement et rendu texte du trait sont des fonctions pures de `src/core`. La 3D, le SVG et les routes ne contiennent aucune règle. |
| III. Un défi, un dossier isolé | Le sujet modifie un fichier partagé des défis, `src/defis/types.ts` : `DefiServeur` reçoit un troisième argument, le musée. Changement fait ici, une fois, avant tout défi. |
| IV. Aucune ressource tierce | three.js est empaqueté par Vite. Aucune image, police ou modèle : les traits sont calculés. Rien à inscrire dans `public/SOURCES.md`. |
| V. Le plus court chemin | Une seule dépendance ajoutée. Pas de surcouche React pour la 3D. Journal en fichier plutôt que base de données. Ordre de coupe écrit dans la spécification. |
| VI. Des tests là où une erreur coûte | Chaque règle du cœur et chaque route a son test. Un test du catalogue vérifie FR-002 à FR-005 sur le contenu lui-même. |

Aucune violation. Revérifié après la conception : inchangé.

## Project Structure

### Documentation (this feature)

```text
specs/001-musee-remanence/
├── spec.md
├── plan.md
├── research.md          # décisions techniques
├── data-model.md        # entités et règle de netteté
├── quickstart.md        # scénarios de vérification
├── contracts/api.md     # routes et objet « musée » offert aux défis
└── tasks.md             # produit par /speckit-tasks
```

### Source Code (repository root)

```text
src/core/
├── index.ts               # point d'entrée : réexporte ce que lisent serveur, web et défis
├── types.ts               # Salle, Souvenir, Point, Visite, Etat
├── catalogue/
│   ├── salles.ts          # les six salles
│   ├── souvenirs.ts       # les souvenirs, un tableau par salle
│   ├── traits.ts          # générateurs : onde, hélice, spirale, orbite, contour
│   └── catalogue.test.ts  # FR-002 à FR-005 vérifiés sur le contenu
├── nettete.ts             # netteté et état à partir de l'heure du dernier ravivage
├── ravivage.ts            # accepter ou non un ravivage ; limite de rythme
├── classement.ts          # exposition éphémère, souvenir du seuil, départage
├── trait-texte.ts         # un trait en caractères braille, largeur donnée
├── musee.ts               # créerMusee(journal, horloge) : l'objet lu par tous les clients
└── *.test.ts

src/server/
├── journal.ts             # journal sur fichier (lecture au démarrage, ajout)
├── routes-musee.ts        # /api/memoire, /api/souvenirs/:id/raviver, /api/visites, /api/promesses
├── app.ts                 # crée le musée, le passe aux défis puis aux routes
├── defis.ts               # brancherDefis(app, defis, musee)
└── *.test.ts

src/defis/types.ts         # DefiServeur = (app, nom, musee) => void

src/web/
├── App.tsx                # routes
├── memoire.ts             # lecture de /api/memoire, ravivage, session anonyme
├── pages/                 # Seuil, Salle, FicheSouvenir, Ephemere, Registre, Sortie, Guidee
├── composants/            # Trait (SVG), Etat, BoutonRaviver
├── visite3d/              # chargé à la demande
│   ├── index.tsx          # page React : monte la scène, sélecteur de niveau, repli
│   ├── scene.ts           # salle, traits en tubes, sol, cartels
│   ├── deplacement.ts     # clavier, souris, toucher
│   ├── pose-longue.ts     # appui maintenu → progression du trait
│   ├── niveau.ts          # détection de l'appareil, mesure de fluidité
│   └── guide.ts           # caméra sur rails
└── style.css              # palette et typographie d'UNIVERS.md

donnees/                   # ignoré par git : visites.jsonl
```

**Structure Decision**: l'organisation existante est conservée. Le contenu et les règles
entrent dans `src/core`, la mémoire commune dans `src/server`, tout l'affichage dans `src/web`.
La 3D est un dossier à part, importé dynamiquement, pour que le seuil reste léger.

## Paliers

Chaque palier se termine par `npm run check`, une vérification dans le navigateur, une fusion
dans `dev` et une promotion. Les heures sont des repères.

| Palier | Contenu | Récits | Repère |
|---|---|---|---|
| T1. Tranche complète | Types, règle de netteté, décision de ravivage, journal, routes, deux souvenirs (l'onde gravitationnelle de 2015 et un souvenir rapporté), seuil, salle, fiche, trait en SVG, bouton Raviver, session anonyme | P1, P2 sur deux pièces | 21h00 |
| T2. La salle en 3D | Scène, traits en tubes, déplacement, pose longue, quatre niveaux, repli, mesure de référence pour GreenSkill | P3 sur une salle | 23h30 |
| T3. Le musée entier | Trente souvenirs avec sources relues, six salles en pages et en 3D, souvenir désigné sur le seuil | P1 à P3 complets | 01h30 |
| T4. Ce qui reste | Exposition éphémère et registre, puis visite guidée, puis sortie et livre d'or | P5, P4, P6 | selon le temps |

Les défis commencent après T1 pour ceux qui lisent le musée (curl-moi ça, IA qu'à demander, Data
Detective), après T3 pour Bug dans la matrice, après T2 pour GreenSkill. T3 est surtout de
l'écriture : il peut avancer dans une seconde copie de travail pendant T2, puisqu'il ne touche
que `src/core/catalogue/`.

## Complexity Tracking

Sans objet : aucune violation de la constitution.
