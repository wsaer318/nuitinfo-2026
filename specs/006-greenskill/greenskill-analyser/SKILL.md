---
name: greenskill-analyser
description: Détecte et corrige les structures de code qui surconsomment (processeur, mémoire, réseau, lectures et écritures) dans un projet TypeScript, React, three.js ou Node. À utiliser quand on demande « réduis la consommation de… », « ce code est-il gourmand ? », une analyse d'éco-conception, ou avec /greenskill-analyser.
---

# GreenSkill Analyseur

## Quand l'utiliser

- On demande de réduire la consommation d'un fichier, d'un dossier ou du projet.
- On demande si du code TypeScript, React, three.js ou Node est gourmand.
- On demande une analyse d'éco-conception, de performance ou de sobriété.
- On utilise la commande `/greenskill-analyser`.
- On demande une mesure comparable avant et après une optimisation.
- On demande de justifier ou de documenter un constat de surconsommation.

## Ce qu'il ne fait pas

- Ne change pas le comportement observable du logiciel.
- Ne modifie pas les tests pour les faire passer artificiellement.
- Ne corrige rien sans mesure préalable.
- Ne suppose pas qu'une baisse théorique du coût est un gain réel.
- Ne certifie pas une amélioration dont la mesure n'est pas reproductible.
- Ne mélange pas plusieurs optimisations dans une même modification.

## La méthode

1. **Cibler** : identifier le fichier ou le dossier demandé. Sans cible précise, analyser `src/`.
2. **Mesurer avant** : rester à la racine du projet analysé et appeler le script par son chemin dans le dossier du skill. Conserver intégralement la sortie.

   - Dans ce dépôt, `node specs/006-greenskill/greenskill-analyser/scripts/mesurer.mjs`.
   - Pour une installation locale au projet, `node .claude/skills/greenskill-analyser/scripts/mesurer.mjs`.
   - Pour une installation globale, `node ~/.claude/skills/greenskill-analyser/scripts/mesurer.mjs` dans un shell qui développe `~`, ou `node "$HOME/.claude/skills/greenskill-analyser/scripts/mesurer.mjs"` sous PowerShell.

   Le premier argument est un dossier source, `src` par défaut. Pour analyser un fichier, passer son dossier parent, par exemple `src/web/visite3d` pour `src/web/visite3d/scene.ts`. Compléter par un relevé des seuls motifs et lignes du fichier à l'aide de `references/motifs.md`, car le script donne le total du dossier et n'affiche que les trois fichiers les plus concernés par motif. Le poids compilé couvre le second dossier d'entrée, `dist/web/assets` par défaut.
3. **Détecter** : rechercher chaque motif décrit dans `references/motifs.md` dans la cible.
4. **Classer** : noter chaque constat par coût estimé — fort, moyen ou faible — et par risque de correction.
5. **Corriger** : traiter un motif à la fois. Relancer les tests après chaque correction. Revenir en arrière si un test échoue.
6. **Mesurer après** : relancer la mesure, comparer les résultats réels avec ceux d'avant et produire un tableau avant/après.

Utiliser les sorties disponibles pour expliquer chaque gain.
Ne pas corriger un motif sans preuve que la cible concernée est active dans le chemin testé.

## Le format du compte rendu

Présenter chaque résultat dans ce tableau :

| Fichier:ligne | Motif | Ce que ça coûte | Correction | Gain mesuré |
|---|---|---|---|---|

Indiquer les mesures avant et après sous le tableau ou dans les colonnes appropriées.

## Règles de prudence

- Ne supprimer aucune fonctionnalité pour améliorer une mesure.
- Ne changer aucune structure dont le comportement n'est pas couvert par les tests.
- Préférer une correction simple et vérifiable à une optimisation risquée.
- Signaler un constat au lieu de le corriger lorsque le gain n'est pas mesurable.
- Ne présenter aucune estimation comme une mesure réelle.
- Conserver les données nécessaires à la reproduction des mesures.
- Documenter la commande, l'environnement et la cible utilisés pour chaque mesure.

## Fichiers du skill

- `references/motifs.md` : le catalogue des motifs gourmands à rechercher.
- `scripts/mesurer.mjs` : la mesure rejouable des coûts de la cible.
