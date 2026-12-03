# Mesure GreenSkill

**Provenance** — commit non noté ; à rejouer.

Pour produire un nouveau relevé depuis la racine du dépôt, partir du commit à analyser et noter le résultat de `git rev-parse HEAD`. Compiler cette version puis lancer le script sur les fichiers obtenus.

```sh
npm run build
node specs/006-greenskill/greenskill-analyser/scripts/mesurer.mjs
```

## Poids des fichiers compilés

| Fichier | Octets | Gzip |
|---|---:|---:|
| dist/web/assets/scene-ilpThfov.js | 571552 | 144023 |
| dist/web/assets/index-Bz2wTosW.js | 346252 | 111449 |
| dist/web/assets/index-Du8CKgws.js | 258515 | 81491 |
| dist/web/assets/index-BmN-4EiS.css | 38511 | 8859 |
| dist/web/assets/index-BIdi4C1M.css | 421 | 265 |

**Total octets** : 1215251
**Total gzip** : 346087

## Occurrences des motifs

| Motif | Occurrences | Trois fichiers les plus concernés |
|---|---:|---|
| objets créés | 19 | src/web/visite3d/scene.ts (19) |
| boucles de rendu | 6 | src/web/visite3d/VisiteSeuil.tsx (3), src/web/visite3d/scene.ts (2), src/web/composants/Trait.tsx (1) |
| minuteries | 8 | src/web/transitions.tsx (2), src/web/composants/BoutonRaviver.tsx (1), src/web/composants/Trait.tsx (1) |
| écouteurs posés | 21 | src/web/visite3d/scene.ts (13), src/web/visite3d/VisiteSeuil.tsx (4), src/web/composants/BarreHaut.tsx (2) |
| lectures de fichier | 2 | src/server/journal.ts (1), src/server/main.ts (1) |
| appels réseau | 2 | src/web/memoire.tsx (2) |
