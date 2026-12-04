# Mesure GreenSkill

**Base** `71d75ea` — corrections 1, 2 et 4 appliquées, non validées.

Relevés effectués sous Windows avec Node.js 24.12.0. Pour chaque version, `npm run build`
précède l’exécution du script sur `src/` et `dist/web/assets/`.

## Poids des fichiers compilés

| Fichier | Octets | Gzip |
|---|---:|---:|
| dist/web/assets/scene-B5n2Hgz4.js | 577030 | 146081 |
| dist/web/assets/index-BxceAoUD.js | 363567 | 116801 |
| dist/web/assets/index-SgeH0EJ3.css | 40421 | 9277 |
| dist/web/assets/web-BBm6bQig.js | 7061 | 2510 |
| dist/web/assets/web-C1KDxAsB.js | 4707 | 2048 |
| dist/web/assets/web-xhfWh6bt.css | 1554 | 547 |
| dist/web/assets/web--uB1jZeN.css | 1394 | 572 |

**Total octets** : 995734
**Total gzip** : 277836

## Occurrences des motifs

| Motif | Occurrences | Trois fichiers les plus concernés |
|---|---:|---|
| objets créés | 25 | src/web/visite3d/scene.ts (25) |
| boucles de rendu | 6 | src/web/visite3d/VisiteSeuil.tsx (3), src/web/visite3d/scene.ts (2), src/web/composants/Trait.tsx (1) |
| minuteries | 8 | src/web/transitions.tsx (2), src/web/composants/BoutonRaviver.tsx (1), src/web/composants/Trait.tsx (1) |
| écouteurs posés | 21 | src/web/visite3d/scene.ts (13), src/web/visite3d/VisiteSeuil.tsx (4), src/web/composants/BarreHaut.tsx (2) |
| lectures de fichier | 2 | src/server/journal.ts (1), src/server/main.ts (1) |
| appels réseau | 8 | src/defis/data-detective/web.tsx (4), src/web/memoire.tsx (2), src/defis/ia-qu-a-demander/server.ts (1) |

## Comparaison sur la même base

L’« Avant » a été rejoué sur `71d75ea`, dans cette copie de travail propre, avant l’application
des corrections. Le commit de [mesures-avant.md](mesures-avant.md) est inconnu. Tout écart avec
ce relevé historique peut aussi refléter d’autres changements de `dev`.

Les occurrences sont des comptages dans le code source. Le déplacement de `readFile` au démarrage
laisse son occurrence dans le code. Les allocations et les calculs par image demandent une mesure
à l’exécution.

| Mesure | Avant | Après | Écart |
|---|---:|---:|---:|
| Poids des fichiers JS et CSS (octets) | 995 718 | 995 734 | +16 |
| Poids gzip des fichiers JS et CSS (octets) | 277 832 | 277 836 | +4 |
| Objets créés | 25 | 25 | 0 |
| Boucles de rendu | 6 | 6 | 0 |
| Minuteries | 8 | 8 | 0 |
| Écouteurs posés | 21 | 21 | 0 |
| Lectures de fichier | 2 | 2 | 0 |
| Appels réseau | 8 | 8 | 0 |
