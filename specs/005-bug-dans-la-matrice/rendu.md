# Bug dans la matrice — document explicatif

## 1. Présentation rapide du projet

Rémanence est un musée fictif des réussites humaines de 2006 à 2046. Le visiteur revient depuis
2046 et traverse six salles, consulte des souvenirs et peut raviver ceux dont la mémoire
s'affaiblit.

Pour le défi « Bug dans la matrice », la mémoire du visiteur se trompe volontairement sur cinq
souvenirs du futur. Les erreurs restent discrètes : un mot, un nombre ou un détail géographique,
identifiables en lisant les fiches et en les comparant au contexte.

## 2. Nombre d'incohérences intégrées

Le défi intègre **5 incohérences** dans cinq souvenirs différents datés de 2031 à 2044.

## 3. Description détaillée de chaque incohérence

### 1. Le soir où Apophis est passé

Dans le cartel, le passage d'Apophis est annoncé ainsi :

> Je me souviens d’avoir revu en classe le passage d’Apophis du 13 avril 2031. Sur l’écran, la maîtresse a arrêté l’animation au moment où les deux trajectoires se frôlaient. Mon voisin a enfin osé effacer la croix qu’il avait mise sur la Terre.

### 2. Un drone vole sur Titan

La ligne « lieu » affiche :

> Mars

alors que le titre et le cartel parlent de Titan.

### 3. La première vague entendue depuis l'espace

Dans le cartel, la mémoire indique :

> Je me souviens de la première vague entendue depuis l'espace. Quatre satellites formaient un triangle de deux millions et demi de kilomètres de côté, ils ont frémi ensemble. Ce soir-là, des écoles du monde entier ont écouté le même son.

### 4. La première étincelle de fusion à ITER

La ligne « lieu » affiche :

> Strasbourg, France

alors que le contexte du souvenir est ITER à Cadarache.

### 5. Une génération sans cancer du col

La ligne « qui » affiche :

> OMS et Assemblée mondiale des sports

dans un souvenir dont le sujet est la santé et l'élimination du cancer du col.

## 4. Emplacement ou contexte

| Incohérence | Adresse | Champ concerné | Contradiction |
|---|---|---|---|
| 1 | `/souvenirs/apophis-2031` | Cartel | Le souvenir est daté 2031 et le cartel parle aussi d'un passage en 2031, contrairement à la date de 2029 de la mémoire source. |
| 2 | `/souvenirs/dragonfly-sur-titan-2035` | Lieu | Le titre et le cartel placent Dragonfly sur Titan, mais la fiche affiche Mars. |
| 3 | `/souvenirs/premiere-vague-lisa-2037` | Cartel | Quatre satellites sont décrits comme formant un triangle de trois sommets. |
| 4 | `/souvenirs/premiere-fusion-iter-2041` | Lieu | Strasbourg remplace Cadarache pour le contexte scientifique d'ITER. |
| 5 | `/souvenirs/generation-sans-cancer-du-col-2044` | Qui | Une Assemblée mondiale des sports remplace une institution sanitaire liée au cancer du col. |

## 5. Intention ou mécanisme narratif

La mémoire de 2046 n'est pas présentée comme simplement cassée : elle déforme des détails précis
et plausibles. La date erronée transforme un souvenir temporel, le lieu erroné déplace un fait
géographique, le nombre de satellites révèle une contradiction géométrique, Strasbourg déplace
un site scientifique et la modification du nom institutionnel introduit une incohérence de domaine.

Chaque indice pointe vers une comparaison visible sur la fiche :

- « Deux dates pour un même passage. »
- « Le même ciel, pas la même planète. »
- « Comptez les sommets. »
- « Le même réacteur, pas le même bassin. »
- « Les bonnes institutions, le mauvais rendez-vous. »

## Comment mener l'enquête

Ouvrez `/defis/bug-dans-la-matrice`. Choisissez un souvenir et un détail dans les listes, puis
cliquez sur « Signaler ce détail ». Une bonne réponse affiche « Bien vu. », ajoute l'explication
et augmente la progression. Le bouton « Donner un indice » révèle successivement l'indice de la
première incohérence encore manquante. L'avancement est conservé dans `sessionStorage`.

Les souvenirs de 2006 à 2026 sont des faits sourcés : aucune incohérence n'y a été placée.
