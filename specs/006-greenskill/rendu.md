# GreenSkill appliqué au musée

## 1. Le skill

- Il analyse le code TypeScript, React, three.js et Node.js.
- Il relève le poids des fichiers compilés et les occurrences de motifs dans les sources.
- Il situe chaque constat dans le code et estime son coût et le risque de la correction.
- Il propose une correction ciblée, puis compare les relevés avant et après.
- Il se trouve dans `specs/006-greenskill/greenskill-analyser/`.

## 2. L’installer et le lancer

Copier le dossier `greenskill-analyser` dans `.claude/skills/` pour le projet ou dans
`~/.claude/skills/` pour tous les projets. Depuis le projet à analyser, lancer le skill avec
l’une de ces deux entrées.

```text
/greenskill-analyser src/web/visite3d
```

```text
réduis la consommation de src/web/visite3d/scene.ts
```

Sans cible précisée, le skill analyse `src/`. Pour cibler un fichier, le script de mesure examine
son dossier parent et l’analyse du skill relève les lignes du fichier demandé. [README](README.md),
[instructions du skill](greenskill-analyser/SKILL.md).

## 3. Les motifs détectés

1. Objets créés à chaque image.
2. Ressources three.js jamais libérées.
3. Rendu continu alors que la scène est immobile.
4. Définition de rendu sans plafond.
5. Appels réseau dans une boucle.
6. Lecture de fichier à chaque requête.
7. Constructions répétées de tableaux ou de chaînes.
8. Recherche répétée dans une liste.
9. Calcul lourd refait à chaque rendu React.
10. Écouteurs, minuteries et observateurs jamais retirés.
11. Import d’une bibliothèque entière.

[Catalogue des motifs et exemples](greenskill-analyser/references/motifs.md).

## 4. Appliqué au musée

| N° | Constat | Décision |
|---|---|---|
| 1 | Le repli HTML relit `index.html` à chaque requête qui l’atteint (`src/server/main.ts`). | **corrigé**. Le serveur lit l’index une fois au démarrage en production. |
| 2 | Le calcul de distance aux arches crée un tableau temporaire par arche et par image (`src/web/visite3d/scene.ts`). | **corrigé**. Une boucle calcule directement le minimum des distances. |
| 3 | La sélection au pointeur parcourt les points des traces candidates (`src/web/visite3d/scene.ts`). | **écarté par le relecteur**. Gain non mesuré pour un risque moyen sur la sélection, à reprendre après la Nuit. |
| 4 | Le coefficient d’amortissement de la présence est recalculé pour chaque trait dans une même image (`src/web/visite3d/scene.ts`). | **corrigé**. Le coefficient est calculé une seule fois par image. |
| 5 | Le journal écrit chaque entrée sur le fil principal avec `appendFileSync` (`src/server/journal.ts`). | **écarté par le relecteur**. Risque élevé sur l’ordre du journal commun. |

**Depuis 02h29, la visite 3D charge `edifice.ts`.** Le palais à trois étages (commit `b19196e`) a remplacé la scène de `scene.ts`, qui ne sert plus que pour ses types. Les corrections 2 et 4 restent dans `scene.ts`, mais le visiteur ne les exécute plus ; `edifice.ts` n’a ni distance aux arches ni amortissement de la présence, il n’y avait donc rien à y reporter. La correction 1, côté serveur, est toujours active.

[Rapport d’analyse et décisions de relecture](rapport.md).

## 5. Les mesures

L’« Avant » correspond au commit `71d75ea`. L’« Après » reprend cette base avec les corrections
1, 2 et 4. Le commit du [relevé historique](mesures-avant.md) est inconnu. Tout écart avec lui
peut aussi refléter d’autres changements de `dev`.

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

Depuis la racine du dépôt, exécuter ces commandes sur la base, puis sur la même base avec les
corrections 1, 2 et 4. [Relevé de la version corrigée](mesures-apres.md).

```sh
npm run build
node specs/006-greenskill/greenskill-analyser/scripts/mesurer.mjs
```

## 6. Limites

Le script relève des tailles de fichiers JS et CSS et compte des occurrences dans le code. Il ne
mesure ni la consommation électrique réelle, ni le temps de calcul côté client, ni les allocations
effectives ou le nombre de lectures disque pendant une visite. Le déplacement d’un appel hors
d’une boucle ou d’une route HTTP peut laisser son compte statique identique. Les mesures de la
version corrigée ont été reproduites à l’identique, à partir des commits 71d75ea et d2ba6bb (poids,
poids compressé et compte de chaque motif).
