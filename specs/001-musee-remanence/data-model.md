# Modèle de données

Tout est dans `src/core`. Les heures sont des millisecondes depuis 1970.

## Salle

| Champ | Type | Règle |
|---|---|---|
| `id` | texte | Stable, en minuscules sans accent : `soigner`, `reparer`, `explorer`, `relier`, `habiter`, `cabinet` |
| `nom` | texte | Nom affiché |
| `presentation` | texte | Une phrase |

## Souvenir

| Champ | Type | Règle |
|---|---|---|
| `id` | texte | Stable, unique, lisible dans une adresse : `onde-gravitationnelle-2015` |
| `salle` | id de salle | |
| `annee` | entier | De 2006 à 2046 |
| `titre` | texte | |
| `lieu` | texte | |
| `qui` | texte | Personne, équipe ou organisme |
| `cartel` | texte | Commence par « Je me souviens », trois phrases au plus |
| `nature` | `archive` ou `rapporte` | `archive` si `annee` ≤ 2026, sinon `rapporte` ; calculée, pas saisie |
| `source` | `{ reference, lien, consulteLe }` | Obligatoire pour une archive, absente pour un rapporté |
| `trait` | 128 points `[x, y, z]` | Chaque coordonnée entre −1 et 1 ; le premier point est le début du trait |
| `evoque` | texte | Ce que le trait représente, pour les lecteurs d'écran et le terminal |

## Visite comptée

Une ligne du journal.

| Champ | Type | Règle |
|---|---|---|
| `id` | texte | Stable : numéro d'ordre dans le journal, préfixé `v` |
| `souvenir` | id de souvenir | |
| `quand` | heure | |
| `provenance` | `pages`, `visite3d`, `terminal`, `assistant` | |

Aucun identifiant de session ni adresse n'y figure.

## Promesse

| Champ | Type |
|---|---|
| `souvenir` | id de souvenir |
| `quand` | heure |

Écrite dans le même journal, avec un champ `genre` qui distingue visite et promesse.

## Mémoire

Reconstruite à partir du journal ; jamais saisie.

| Champ | Type |
|---|---|
| `ouvertLe` | heure de la première mise en ligne (variable `OUVERT_LE`, sinon heure du premier démarrage, écrite en tête du journal) |
| `souvenirs[id].dernierRavivage` | heure, ou absente si jamais ravivé |
| `souvenirs[id].ravivages` | entier |

## Netteté et état

`nettete(souvenir, depuis, maintenant)` où `depuis` est `dernierRavivage`, ou `ouvertLe` si le
souvenir n'a jamais été ravivé. Soit `h` le nombre d'heures écoulées.

| Heures écoulées | État | Part du trait dessinée |
|---|---|---|
| 0 à 12 | `net` | de 1 à 0,75 |
| 12 à 72 | `voile` | de 0,75 à 0,35 |
| 72 à 120 | `presque-efface` | de 0,35 au plancher |
| au-delà de 120 | `presque-efface` | le plancher |

- Plancher : 0,20 pour une archive, 0,08 pour un rapporté.
- La part dessinée décroît de façon linéaire dans chaque intervalle et ne remonte jamais sans
  ravivage.
- Un souvenir rapporté atteint son plancher plus bas : à durée égale après 72 heures, sa part est
  inférieure à celle d'une archive (FR-012).

## Décision de ravivage

`deciderRavivage(demande, memoire, recents, maintenant)` renvoie l'un de :

| Résultat | Condition | Effet |
|---|---|---|
| `inconnu` | l'identifiant n'est pas au catalogue | aucun |
| `repete` | la même session a ravivé ce souvenir il y a moins de dix minutes | aucun : ni compteur, ni heure |
| `sature` | trente ravivages déjà acceptés dans la minute écoulée | aucun |
| `accepte` | sinon | une visite est ajoutée au journal ; `dernierRavivage` = maintenant ; `ravivages` + 1 |

`recents` (session et souvenir → heure) reste en mémoire et se vide au redémarrage.

## Classement

- `plusMenaces(memoire, maintenant, n)` : les `n` souvenirs à la part dessinée la plus faible. À
  égalité : les rapportés d'abord, puis l'année la plus lointaine, puis l'identifiant.
- L'exposition éphémère est `plusMenaces(…, 5)` ; le souvenir désigné sur le seuil est le premier.
