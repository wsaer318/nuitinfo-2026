# Nuit de l'Info 2026

Site web réalisé pendant la Nuit de l'Info 2026, en réponse au sujet national : **Rémanence**,
le musée des réussites de l'Humanité, de 2006 à 2046.

Site en ligne : <https://remanence.51.178.84.135.nip.io/>

## Défis relevés

| Défi | Où le voir | Rendu |
|---|---|---|
| curl-moi ça | `curl -sL https://remanence.51.178.84.135.nip.io/` | [specs/002-curl-moi-ca/rendu.md](specs/002-curl-moi-ca/rendu.md) |
| IA qu'à demander | serveur MCP `https://remanence.51.178.84.135.nip.io/mcp`, [README](src/defis/ia-qu-a-demander/README.md) | [specs/003-ia-qu-a-demander/rendu.md](specs/003-ia-qu-a-demander/rendu.md) |
| Data Detective | <https://remanence.51.178.84.135.nip.io/defis/data-detective> | [specs/004-data-detective/rendu.md](specs/004-data-detective/rendu.md) |
| Bug dans la matrice | <https://remanence.51.178.84.135.nip.io/defis/bug-dans-la-matrice> | [document explicatif](#bug-dans-la-matrice--document-explicatif), plus bas |
| GreenSkill | le skill [specs/006-greenskill/greenskill-analyser/](specs/006-greenskill/greenskill-analyser/) | [specs/006-greenskill/rendu.md](specs/006-greenskill/rendu.md) |

## Lancer le site

Il faut Node 24 ou plus récent.

```sh
npm install
npm run prod
```

Le site est servi sur <http://localhost:3000>.

## Développer

```sh
npm run dev
```

L'interface s'ouvre sur <http://localhost:5173>, avec rechargement à chaque modification.
Avant de proposer un changement, cette commande doit passer :

```sh
npm run check
```

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/core/` | Les données et les règles du sujet, sans interface ni HTTP |
| `src/server/` | Le serveur, qui expose l'API et sert l'interface |
| `src/web/` | L'interface |
| `src/defis/` | Un dossier par défi relevé |

Le sujet et les défis relevés sont décrits dans [docs/SUJET.md](docs/SUJET.md) et
[docs/DEFIS.md](docs/DEFIS.md). Les règles de contribution sont dans [AGENTS.md](AGENTS.md).

## Bug dans la matrice : document explicatif

> À lire après l'enquête : cette section révèle les incohérences cachées dans le musée.

### 1. Présentation rapide du projet

Rémanence est un musée fictif des réussites humaines de 2006 à 2046. Le visiteur revient depuis
2046 et traverse six salles, consulte des souvenirs et peut raviver ceux dont la mémoire
s'affaiblit.

Pour le défi « Bug dans la matrice », la mémoire du visiteur se trompe volontairement sur cinq
souvenirs du futur. Les erreurs restent discrètes : un mot, un nombre ou un détail géographique,
identifiables en lisant les fiches et en les comparant au contexte.

### 2. Nombre d'incohérences intégrées

Le défi intègre **5 incohérences** dans cinq souvenirs différents datés de 2034 à 2046.

### 3. Description détaillée de chaque incohérence

#### 1. Près d’un tiers de la planète protégé

Dans le titre, la proportion annoncée est « près d’un tiers ». Dans le cartel, la mémoire indique
une autre proportion :

> Je me souviens du jour où presque la moitié de la planète s’est retrouvée sous protection. Sur la carte du village, la nouvelle zone protégée rejoignait celle d’à côté par un bras de rivière. Une habitante a enfin pu signaler les obstacles au passage des animaux sur les deux berges.

#### 2. Un drone vole sur Titan

La ligne « lieu » affiche :

> Mars

alors que le titre et le cartel parlent de Titan.

#### 3. La première vague entendue depuis l'espace

Dans le cartel, la mémoire indique :

> Je me souviens de la première vague entendue depuis l'espace. Quatre satellites formaient un triangle de deux millions et demi de kilomètres de côté, ils ont frémi ensemble. Ce soir-là, des écoles du monde entier ont écouté le même son.

#### 4. Le jour où ce musée a ouvert

La fiche affiche l'année 2046, tandis que le cartel dit :

> Je me souviens d'avoir visité ce musée en 2045.

Le texte complet de la mémoire est :

> Je me souviens d'avoir visité ce musée en 2045. Tout ce qui y était accroché avait fini par arriver, et plus personne n'y trouvait rien d'extraordinaire. C'est en revenant que j'ai compris qu'il restait à le faire.

#### 5. Une génération sans cancer du col

La ligne « qui » affiche :

> OMS et Assemblée mondiale des sports

dans un souvenir dont le sujet est la santé et l'élimination du cancer du col.

### 4. Emplacement ou contexte

| Incohérence | Adresse | Champ concerné | Contradiction |
|---|---|---|---|
| 1 | `/souvenirs/aires-protegees-kunming-montreal-2034` | Cartel | Le titre annonce « près d’un tiers », tandis que le cartel dit « presque la moitié ». |
| 2 | `/souvenirs/dragonfly-sur-titan-2035` | Lieu | Le titre et le cartel placent Dragonfly sur Titan, mais la fiche affiche Mars. |
| 3 | `/souvenirs/premiere-vague-lisa-2037` | Cartel | Quatre satellites sont décrits comme formant un triangle de trois sommets. |
| 4 | `/souvenirs/visite-du-musee-2046` | Cartel | L'année affichée est 2046, tandis que le cartel parle d'une visite en 2045. |
| 5 | `/souvenirs/generation-sans-cancer-du-col-2044` | Qui | Une Assemblée mondiale des sports remplace une institution sanitaire liée au cancer du col. |

### 5. Intention ou mécanisme narratif

La mémoire de 2046 n'est pas présentée comme simplement cassée : elle déforme des détails précis
et plausibles.

1. Pour les aires protégées, elle transforme « près d’un tiers » en « presque la moitié » :
   **Faire contredire une mesure visible par une autre formulation visible sur la même fiche.**
2. Pour Dragonfly, elle déplace Titan vers Mars : **Transformer une mémoire géographique par une
   substitution discrète visible sur plusieurs éléments du musée.**
3. Pour LISA, elle remplace trois satellites par quatre dans un triangle :
   **Distinguer une mémoire exacte d’une géométrie impossible à quatre sommets.**
4. Pour le musée, elle transforme l’année de visite 2046 en 2045 :
   **Faire contredire une date du titre annuel par celle du texte du même souvenir.**
5. Pour le cancer du col, elle remplace une institution sanitaire par une institution sportive :
   **Remplacer discrètement un acteur sanitaire par une institution qui semble similaire mais
   n’a pas sa place ici.**

Les indices de la page d’enquête sont :

- « Un tiers ou une moitié : quelle proportion reste-t-elle ? »
- « Le même ciel, pas la même planète. »
- « Comptez les sommets. »
- « Deux dates pour une seule visite. »
- « Les bonnes institutions, le mauvais rendez-vous. »

### Comment mener l'enquête

Ouvrez `/defis/bug-dans-la-matrice`. Choisissez un souvenir et un détail dans les listes, puis
cliquez sur « Signaler ce détail ». Une bonne réponse affiche « Bien vu. », ajoute l'explication
et augmente la progression. Le bouton « Donner un indice » révèle successivement l'indice de la
première incohérence encore manquante. L'avancement est conservé dans `sessionStorage`.

Les souvenirs de 2006 à 2026 sont des faits sourcés : aucune incohérence n'y a été placée.

## Licence

[MIT](LICENSE).
