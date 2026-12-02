<!--
Sync Impact Report
- Version : modèle vierge → 1.0.0 (première ratification)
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
- La branche `main` peut être déployée à tout instant. Rien n'y entre sans que `npm run check`
  passe (lint, types, tests, build).
- Un travail inachevé reste sur sa branche. On ne fusionne pas « pour avancer ».

Raison : un site cassé à 08h01 vaut zéro sur le sujet et sur les cinq défis à la fois.

### II. Le cœur ne connaît pas l'affichage

- `src/core` contient les données et les règles du sujet national. Il n'importe ni `hono`, ni
  `react`, ni rien de `src/server`, `src/web` ou `src/defis`. Le lint le refuse.
- L'interface, l'API, une sortie texte, un serveur MCP ou une IA lisent ce même cœur. Aucune
  règle du sujet n'est réécrite ailleurs.

Raison : plusieurs défis demandent de servir le même contenu à un autre client. Avec un cœur
séparé, chacun coûte quelques heures ; sans lui, une réécriture.

### III. Un défi, un dossier isolé

- Le code d'un défi vit dans `src/defis/<nom>/` et nulle part ailleurs. Le site le découvre tout
  seul à partir de `web.tsx` et `server.ts`.
- Ajouter un défi ne modifie aucun fichier partagé. Supprimer son dossier le retire entièrement.
- Un défi peut lire `src/core`. Il ne dépend jamais d'un autre défi.
- Un défi qui échoue est signalé et ignoré : il ne fait pas tomber le site.

Raison : deux personnes, ou deux sessions d'assistant, avancent en parallèle sans conflit de
fusion, et un défi abandonné à 4h ne laisse aucune trace.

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
- Le texte déposé pour un défi s'écrit au fil du travail dans `specs/<n>-<défi>/rendu.md`.
- Échéances : cinq défis choisis avant 21h30 ; plus de nouveau défi après 05h00 ; corrections
  seulement après 06h30 ; rendus déposés à 07h00.
- `DEFIS.md` dit à tout moment quels défis sont retenus, qui les porte et où ils en sont.
- Les spécifications et les décisions vivent dans le dépôt. Le journal des sessions d'assistant
  vit dans Global Brain. Aucun fait n'est tenu aux deux endroits.

## Gouvernance

- Cette constitution prime sur les habitudes et sur les plans. Un plan qui la contredit est
  corrigé, ou la constitution est amendée d'abord.
- Un amendement se fait par `/speckit-constitution`, avec une version incrémentée : majeure pour
  un principe retiré ou redéfini, mineure pour un principe ajouté, correctif pour une
  reformulation.
- Chaque plan vérifie sa conformité aux six principes avant l'implémentation.
- Les consignes de tous les jours sont dans `AGENTS.md`.

**Version** : 1.0.0 | **Ratifiée** : 2026-12-02 | **Dernier amendement** : 2026-12-02
