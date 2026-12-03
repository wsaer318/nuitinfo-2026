# Tasks: Rémanence, le musée des réussites de l'Humanité

**Input**: [plan.md](plan.md), [spec.md](spec.md), [data-model.md](data-model.md),
[contracts/api.md](contracts/api.md), [research.md](research.md), [quickstart.md](quickstart.md)

**Tests**: demandés par la constitution (principe VI) : chaque règle du cœur et chaque route a
son test. L'interface se vérifie dans le navigateur avec `quickstart.md`.

**Paliers** : T1 = phases 1 à 4 ; T2 = phase 5 ; T3 = phase 6 ; T4 = phases 7 à 9.

## Phase 1: Setup

- [x] T001 Ajouter `donnees/` et `donnees-essai/` à `.gitignore` et à `.dockerignore`
- [x] T002 Poser la palette, les piles de polices et les thèmes d'UNIVERS.md en variables CSS dans `src/web/style.css`

## Phase 2: Fondations (bloquent tous les récits)

- [x] T003 Définir `Salle`, `Souvenir`, `Point`, `Visite`, `Promesse`, `Memoire`, `Etat`, `Provenance`, `Journal` dans `src/core/types.ts`, champs et règles de `data-model.md`
- [x] T004 [P] Écrire les générateurs de traits (onde à fréquence montante, hélice, spirale, orbite, contour), tous ramenés à 128 points entre −1 et 1, dans `src/core/catalogue/traits.ts`, avec `src/core/catalogue/traits.test.ts`
- [x] T005 [P] Écrire `nettete()` et `etatDe()` selon la table de `data-model.md` (net 0–12 h de 1 à 0,75 ; voilé 12–72 h de 0,75 à 0,35 ; presque effacé 72–120 h jusqu'au plancher ; plancher 0,20 archive, 0,08 rapporté) dans `src/core/nettete.ts`, avec `src/core/nettete.test.ts`
- [x] T006 [P] Écrire `deciderRavivage()` (résultats `inconnu`, `repete` sous dix minutes pour la même session et le même souvenir, `sature` au-delà de trente acceptés par minute, `accepte`) dans `src/core/ravivage.ts`, avec `src/core/ravivage.test.ts`
- [x] T007 [P] Écrire `plusMenaces()` (part dessinée croissante ; à égalité rapportés d'abord, puis année la plus lointaine, puis identifiant) dans `src/core/classement.ts`, avec `src/core/classement.test.ts`
- [x] T008 Écrire les six salles dans `src/core/catalogue/salles.ts` et deux souvenirs dans `src/core/catalogue/souvenirs.ts` : `onde-gravitationnelle-2015` (salle `explorer`, source ligo.org relue) et un souvenir rapporté de la même salle ancré sur LISA (2035, ESA)
- [x] T009 Écrire `src/core/catalogue/catalogue.test.ts` : identifiants uniques, années 2006–2046, cartel commençant par « Je me souviens » et de trois phrases au plus, source présente pour toute archive et absente pour tout rapporté, 128 points par trait. Les seuils de FR-002 (cinq par salle, 2006 et 2046) sont écrits mais désactivés jusqu'à T035
- [x] T010 Écrire `creerMusee(journal, horloge)` et le journal en mémoire dans `src/core/musee.ts` (membres de `contracts/api.md`), avec `src/core/musee.test.ts` : reconstruction depuis le journal, ravivage accepté puis répété, deux sessions, visites par souvenir
- [x] T011 Réexporter le tout depuis `src/core/index.ts` en gardant `etat()` existant
- [x] T012 Écrire le journal sur fichier (lecture au démarrage, ajout d'une ligne, `DOSSIER_DONNEES`, `OUVERT_LE`) dans `src/server/journal.ts`, avec `src/server/journal.test.ts` sur un dossier temporaire
- [x] T013 Ajouter le troisième argument `musee` à `DefiServeur` dans `src/defis/types.ts`, le transmettre dans `src/server/defis.ts`, adapter `src/defis/_modele/server.ts` et `src/server/app.test.ts`
- [x] T014 Écrire les routes `GET /api/memoire`, `GET /api/catalogue`, `POST /api/souvenirs/:id/raviver`, `GET /api/visites` dans `src/server/routes-musee.ts`, les brancher dans `src/server/app.ts`, créer le musée dans `src/server/main.ts`, avec `src/server/routes-musee.test.ts` (200 accepté, 200 répété, 404, 429, égalité visites/ravivages)

## Phase 3: User Story 1 - Visiter le musée, salle par salle (P1)

**Goal**: du seuil à la fiche d'un souvenir, en pages ordinaires.

**Independent Test**: lignes 1 à 4 de `quickstart.md`.

- [x] T015 [US1] Écrire la lecture de la mémoire (`/api/memoire`, décalage d'horloge avec le serveur, état « indisponible » si l'appel échoue) et le contexte React dans `src/web/memoire.ts`
- [x] T016 [P] [US1] Écrire le composant `Trait` (SVG, projection des points, part dessinée par `pathLength` et `stroke-dasharray`, reste du trait en pointillé pâle, `<title>` avec `evoque`, or avant 2027 et cyan après) dans `src/web/composants/Trait.tsx`
- [x] T017 [P] [US1] Écrire le composant `Etat` (mot « net », « voilé », « presque effacé », pictogramme, jamais la couleur seule) dans `src/web/composants/Etat.tsx`
- [x] T018 [US1] Écrire la page du seuil (nom, phrase d'accueil, six salles avec répartition par état) dans `src/web/pages/Seuil.tsx`
- [x] T019 [US1] Écrire la page d'une salle (souvenirs par année, titre, année, état, trait, distinction réel/rapporté écrite) dans `src/web/pages/Salle.tsx`
- [x] T020 [US1] Écrire la fiche d'un souvenir (cartel, relevé en chasse fixe, « archive » avec référence et lien, ou « rapporté ») dans `src/web/pages/FicheSouvenir.tsx`
- [x] T021 [US1] Déclarer les routes `/`, `/salles/:id`, `/souvenirs/:id` et une page « introuvable » dans `src/web/App.tsx`, en gardant le montage des défis

## Phase 4: User Story 2 - Voir les souvenirs s'effacer et les raviver (P2)

**Goal**: un ravivage change l'état pour tout le monde.

**Independent Test**: lignes 5 à 10 de `quickstart.md`, puis la simulation de trois jours.

- [x] T022 [US2] Ajouter `raviver(id, provenance)` et la session anonyme (`sessionStorage`, en-tête `X-Session`) dans `src/web/memoire.ts`
- [x] T023 [US2] Écrire `BoutonRaviver` (bouton ordinaire, zone `aria-live`, messages « Ce souvenir est de nouveau net pour tous », « déjà net », « réessayez ») dans `src/web/composants/BoutonRaviver.tsx` et l'ajouter à la fiche
- [x] T024 [US2] Animer le redessin du trait dans `src/web/composants/Trait.tsx`, sans animation si `prefers-reduced-motion`
- [x] T025 [US2] Ajouter au seuil le souvenir désigné (`plusMenaces(1)`), son début de trait et l'action « Raviver ce souvenir pour tout le monde » dans `src/web/pages/Seuil.tsx`
- [x] T026 Vérifier T1 : `npm run check`, lignes 1 à 10 de `quickstart.md` et la simulation de trois jours dans le navigateur avec `npm run prod`

**Checkpoint T1** : fusion dans `dev`, promotion.

## Phase 5: User Story 3 - Parcourir le musée en 3D (P3)

**Goal**: une salle en 3D, fluide sur l'appareil du visiteur.

**Independent Test**: lignes 11 à 14 de `quickstart.md`.

**Écarts de réalisation (3 décembre, décidés avec l'utilisateur après essai)** :

- La 3D n'est pas rangée dans `/visite` : elle est le seuil lui-même. Le musée se visite de deux
  façons, **Scène** (`/`, plein écran, sans défilement) et **Pages** (`/salles`, `/salles/:id`,
  `/souvenirs/:id`), reliées par un commutateur qui garde la salle ou le souvenir en cours.
  L'état de la Scène est dans l'adresse (`?salle=`, `?souvenir=`).
- Tout se fait à la souris ou au doigt : chaque geste a une commande visible (rail des salles,
  frise 2006–2046, boutons + et −, « Vue d'ensemble », croix, « Maintenir pour raviver »). Le
  clavier est un équivalent, pas le seul chemin.
- Les fichiers prévus (`deplacement.ts`, page `/visite`) sont remplacés par `scene.ts`,
  `VisiteSeuil.tsx`, `niveau.ts`, `cadrage.ts` et `disposition.ts` dans `src/web/visite3d/`.
- Fluidité : la définition de rendu s'adapte en continu et le nombre de pixels est plafonné ; le
  changement de niveau n'est qu'un dernier recours. Le diorama n'est plus plafonné à 30 images
  par seconde.
- Une police libre est embarquée : Fraunces (`@fontsource-variable/fraunces`, SIL OFL 1.1),
  inscrite dans `public/SOURCES.md`.
- Le catalogue compte 38 souvenirs, dont une pièce du concours Lépine (Dreeft, 2023).

- [x] T027 [US3] Installer `three` 0.187.0 dans `dependencies` et `@types/three` 0.187.0 dans `devDependencies` (`package.json`), versions exactes
- [x] T028 [US3] Écrire la détection du niveau, la mesure de fluidité, la descente automatique et la mémorisation du choix manuel dans `src/web/visite3d/niveau.ts`
- [x] T029 [US3] Écrire la scène (sol, traits en tubes avec part dessinée, copie retournée pour le reflet, cartels, couleurs or et cyan, halo au premier niveau) dans `src/web/visite3d/scene.ts`
- [x] T030 [P] [US3] Écrire le déplacement clavier, souris et toucher dans `src/web/visite3d/deplacement.ts`
- [x] T031 [P] [US3] Écrire la pose longue (appui maintenu, trait prolongé depuis son extrémité, retour si relâché, ravivage quand complet) dans `src/web/visite3d/pose-longue.ts`
- [x] T032 [US3] Écrire la page `/visite` (import dynamique, sélecteur de niveau, repli en galerie de cartels sans WebGL ou avec moins d'animations, retour à la fiche si le contexte graphique est perdu, compteur `?mesure=1`) dans `src/web/visite3d/index.tsx` et la route dans `src/web/App.tsx`
- [ ] T033 Vérifier T2 : `npm run check`, lignes 11 à 14 de `quickstart.md`, three.js absent du lot du seuil, mesures de référence notées dans `specs/001-musee-remanence/quickstart.md`

**Checkpoint T2** : fusion dans `dev`, promotion.

## Phase 6: Le musée entier (suite de P1 à P3)

- [x] T034 [US1] Écrire les souvenirs des six salles dans `src/core/catalogue/souvenirs.ts` à partir de la présélection, chaque source relue avant écriture ; au moins un réel et un rapporté par salle, 2006 et 2046 présents
- [x] T035 [US1] Activer les seuils de FR-002 dans `src/core/catalogue/catalogue.test.ts`
- [ ] T036 [US3] Relier les salles entre elles dans `src/web/visite3d/scene.ts` (passage d'une salle à l'autre, or puis cyan en franchissant 2026)
- [ ] T037 Vérifier T3 : `npm run check`, lecture de chaque fiche dans le navigateur, ligne 15 de `quickstart.md`

**Checkpoint T3** : fusion dans `dev`, promotion.

## Phase 7: User Story 5 - Exposition éphémère et registre (P5)

- [x] T038 [P] [US5] Écrire la page de l'exposition éphémère dans `src/web/pages/Ephemere.tsx` et sa route
- [x] T039 [P] [US5] Écrire la page du registre (visites par souvenir, total égal au compteur) dans `src/web/pages/Registre.tsx` et sa route

## Phase 8: User Story 4 - Visite guidée (P4)

- [ ] T040 [US4] Écrire la caméra sur rails avec pause, reprise, suivant, sortie dans `src/web/visite3d/guide.ts`
- [ ] T041 [US4] Écrire la visite guidée en pages dans `src/web/pages/Guidee.tsx` et sa route

## Phase 9: User Story 6 - Sortie et livre d'or (P6)

- [x] T042 [US6] Ajouter `promettre()` et `promesses()` au musée (`src/core/musee.ts`) et les routes `/api/promesses` (`src/server/routes-musee.ts`), avec leurs tests
- [x] T043 [US6] Écrire la page de sortie (souvenirs ravivés pendant la visite, traits réunis, promesse, compteurs) dans `src/web/pages/Sortie.tsx` et sa route

## Phase 10: Finitions

- [ ] T044 Contrôler les contrastes, le focus visible, le zoom à 200 % et un écran de 360 px sur toutes les pages (`src/web/style.css`)
- [ ] T045 Vérifier la persistance après redéploiement sur l'hébergement retenu (volume pour `DOSSIER_DONNEES`, `Dockerfile`)
- [ ] T046 Dérouler tout `quickstart.md` sur le site en ligne

## Dépendances

- Phase 2 avant tout. T004 à T007 en parallèle ; T008 après T004 ; T010 après T005 à T008 ; T014 après T010, T012, T013.
- US1 (phase 3) après la phase 2 ; US2 après US1 ; US3 après US2.
- T034 ne touche que `src/core/catalogue/` : il peut avancer dans une seconde copie de travail pendant la phase 5.
- US5, US4, US6 sont indépendants entre eux ; US4 demande US3.

## Stratégie

Le minimum présentable est le checkpoint T1 : deux souvenirs, du seuil au ravivage. Chaque
checkpoint suivant ajoute sans casser. L'ordre de coupe est dans les hypothèses de la
spécification.
