<!--
Sync Impact Report
- Version : 1.2.0 → 1.2.1 (CORRECTIF : `DEFIS.md` est déplacé dans `docs/` ; la méthode de travail
  précise ce que git suit et ce qui reste local)
- 1.1.0 → 1.2.0 (MINEUR : le principe III distingue trois natures de défi ; la méthode de travail
  allège le plan des défis et impose une copie de travail par session parallèle. Amendement issu
  d'une critique indépendante)
- 1.0.0 → 1.1.0 (MINEUR : le principe I distingue `main`, ce qui est en ligne, de `dev`, la
  branche d'intégration ; la méthode de travail fixe la promotion de `dev` vers `main`)
- Historique : modèle vierge → 1.0.0 (première ratification)
- Principes ajoutés : I. Un site en ligne à tout moment ; II. Le cœur ne connaît pas l'affichage ;
  III. Un défi, un dossier isolé ; IV. Aucune ressource tierce, tout sous licence libre ;
  V. Le plus court chemin vers le critère ; VI. Des tests là où une erreur coûte cher
- Sections ajoutées : Contraintes techniques ; Méthode de travail pendant la Nuit ; Gouvernance
- Sections supprimées : aucune
- Modèles à vérifier : plan-template.md (contrôle « Constitution Check ») et tasks-template.md
  lisent cette constitution à l'exécution ; aucun changement nécessaire
- TODO différés : choix de l'hébergeur (voir Contraintes techniques)
-->

# Constitution du projet Nuit de l'Info 2026

## Principes fondamentaux

### I. Un site en ligne à tout moment (NON NÉGOCIABLE)

- Le rendu est un site web que le jury visite. Il doit être en ligne à 08h01 le vendredi.
- `main` est ce qui est en ligne. Seule `dev` y entre, par avance rapide (`npm run promouvoir`),
  après avoir vu le site tourner dans le navigateur.
- `dev` est la branche d'intégration. Une branche de défi y est fusionnée quand `npm run check`
  passe (lint, types, tests, build).
- Un travail inachevé reste sur sa branche. On ne fusionne pas « pour avancer ».
- Personne ne valide directement sur `main`.

Raison : un site cassé à 08h01 vaut zéro sur le sujet et sur les cinq défis à la fois. Les tests
ne couvrent pas l'interface, donc deux défis qui passent chacun `check` peuvent se gêner une fois
réunis : `dev` est l'endroit où on le découvre, pas le site en ligne.

### II. Le cœur ne connaît pas l'affichage

- `src/core` contient les données et les règles du sujet national. Il n'importe ni `hono`, ni
  `react`, ni rien de `src/server`, `src/web` ou `src/defis`. Le lint le refuse.
- L'interface, l'API, une sortie texte, un serveur MCP ou une IA lisent ce même cœur. Aucune
  règle du sujet n'est réécrite ailleurs.

Raison : plusieurs défis demandent de servir le même contenu à un autre client. Avec un cœur
séparé, chacun coûte quelques heures ; sans lui, une réécriture.

### III. Un défi, un dossier isolé

- Le code d'un défi vit dans `src/defis/<nom>/`. Le site le découvre tout seul à partir de
  `web.tsx` et `server.ts`.
- Un défi peut lire `src/core`. Il ne dépend jamais d'un autre défi : le lint le refuse.
- Un défi qui échoue au chargement est signalé et ignoré : il ne laisse ni page, ni route, ni
  middleware, et ne fait pas tomber le site.
- Tous les défis ne tiennent pas dans un dossier. Sa spécification dit à quelle nature il
  appartient :
  - **module autonome** : une page, un widget ou des routes. Il ne touche aucun fichier partagé
    et supprimer son dossier le retire entièrement ;
  - **changement transversal** : il touche `src/core`, l'accueil, le Dockerfile ou tout le site.
    La spécification liste les fichiers partagés touchés, et une seule personne les modifie ;
  - **livrable externe** : un paquet, une vidéo, un texte. La spécification dit où il est produit
    et quelle preuve est déposée.

Raison : sur les modules autonomes, deux personnes ou deux sessions d'assistant avancent en
parallèle sans conflit de fusion, et un défi abandonné à 4h ne laisse aucune trace. Nommer les
changements transversaux à l'avance évite que deux sessions modifient le même fichier.

### IV. Aucune ressource tierce, tout sous licence libre

- Le site ne charge rien depuis un tiers à la visite : polices, scripts, images, vidéos et mesure
  d'audience sont servis par le site lui-même.
- Toute ressource ajoutée dans `public/` est libre de droit et inscrite dans
  `public/SOURCES.md` avec son origine et sa licence.
- Le projet est publié sous licence libre (fichier `LICENSE`).

Raison : le règlement impose la licence libre et les ressources libres de droit, et un site sans
appel tiers reste exact quand on décrit ce qu'il collecte.

### V. Le plus court chemin vers le critère

- On livre d'abord la version la plus simple qui satisfait les éléments attendus, puis on
  améliore s'il reste du temps.
- Une dépendance n'est ajoutée que si elle fait gagner plus de temps qu'elle n'en coûte à
  comprendre. Elle est installée en version exacte.

Raison : la Nuit dure quinze heures. Un défi rendu à 80 % rapporte plus que deux défis à 40 %.

### VI. Des tests là où une erreur coûte cher

- Chaque règle de `src/core` a un test.
- Chaque route du serveur a au moins un test qui l'appelle.
- L'interface n'a pas de test automatique : elle se vérifie dans le navigateur.

Raison : le cœur est lu par tout le reste, donc une erreur s'y propage partout ; l'interface
change trop vite pendant la Nuit pour que ses tests survivent.

## Contraintes techniques

- TypeScript partout. Serveur Hono, interface React compilée par Vite, un seul `package.json`.
- Node 24 exécute le TypeScript du serveur directement, sans compilation. Conséquences : les
  imports portent leur extension (`./app.ts`) et seule la syntaxe effaçable est permise (pas
  d'`enum`, pas de propriétés déclarées dans les paramètres d'un constructeur).
- Un seul processus sert l'API et l'interface compilée (`npm start`).
- L'hébergeur n'est pas encore choisi. Il doit exécuter Node 24 ou un conteneur Docker, et
  laisser passer les clients en ligne de commande.

## Méthode de travail pendant la Nuit

- Le sujet national fait l'objet d'une spécification complète : `/speckit-specify`, puis
  `/speckit-clarify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`.
- Chaque défi retenu a sa propre spécification, sur sa propre branche. Ses critères
  d'acceptation reprennent les « éléments attendus » publiés sur la page du défi. Le parcours est
  court : `/speckit-specify`, `/speckit-plan`, `/speckit-tasks`, `/speckit-implement`.
- Pour un défi, le plan se limite à `plan.md`. `research.md`, `data-model.md`, `contracts/` et
  `quickstart.md` ne sont produits que si une décision reste réellement à prendre.
- Un module autonome de moins de deux heures peut se contenter de `/speckit-specify` : on code
  ensuite directement, et les critères sont cochés dans `rendu.md`.
- Deux sessions qui travaillent en même temps ont chacune leur copie de travail (worktree) et
  leurs ports (`PORT`, `PORT_WEB`). Une seule copie ne porte qu'une spécification à la fois.
- Le texte déposé pour un défi s'écrit au fil du travail dans `specs/<n>-<défi>/rendu.md`.
- Les branches de spécification partent de `dev` et y reviennent. `dev` est promue vers `main` à
  chaque palier vérifié, et une dernière fois avant 07h00 : ce qui reste sur `dev` à 08h01 n'est
  pas rendu.
- Échéances : cinq défis choisis avant 21h30 ; plus de nouveau défi après 05h00 ; corrections
  seulement après 06h30 ; rendus déposés à 07h00.
- `docs/DEFIS.md` dit à tout moment quels défis sont retenus, qui les porte et où ils en sont.
- Les spécifications et les décisions vivent dans le dépôt. Le journal des sessions d'assistant
  vit dans Global Brain. Aucun fait n'est tenu aux deux endroits.
- Git suit ce qu'il faut pour construire, lancer et comprendre le site. Les missions d'agents,
  les essais et l'outillage restent locaux, dans `bac_a_sable/` et les dossiers ignorés.

## Gouvernance

- Cette constitution prime sur les habitudes et sur les plans. Un plan qui la contredit est
  corrigé, ou la constitution est amendée d'abord.
- Un amendement se fait par `/speckit-constitution`, avec une version incrémentée : majeure pour
  un principe retiré ou redéfini, mineure pour un principe ajouté, correctif pour une
  reformulation.
- Chaque plan vérifie sa conformité aux six principes avant l'implémentation.
- Les consignes de tous les jours sont dans `AGENTS.md`.

**Version** : 1.2.1 | **Ratifiée** : 2026-12-02 | **Dernier amendement** : 2026-12-02
