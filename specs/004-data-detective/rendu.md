# Rendu Data Detective

## Le résultat contrôlé

La page `/defis/data-detective` classe jusqu’à cinq souvenirs, les plus ravivés parmi ceux qui ont été ravivés au moins une fois. Elle met en avant le souvenir le plus ravivé et donne accès à sa fiche, où figure le même compteur.

## La preuve

Un ravivage accepté ajoute une visite au journal et augmente de 1 le compteur du souvenir. Une même session ne compte qu’une fois par souvenir en dix minutes.

Le tableau du premier souvenir affiche l’identifiant, la date, l’heure et la provenance de chaque visite comptée. Sous le tableau, une phrase indique si le nombre de lignes correspond au compteur affiché. Lors de la vérification, deux lignes correspondaient aux deux ravivages de la fiche.

## Le cas rejoué

Le bouton « Rejouer une visite en double » crée une copie des visites du premier souvenir et ajoute une copie de la dernière ligne. La ligne ajoutée porte la mention « en double ». Le rejeu vérifié affiche trois ravivages, puis deux après correction. Le journal et le compteur de la fiche restent intacts.

Si le musée est vide, la page signale que le rejeu utilise des visites d’exemple.

## La décision et sa trace

Le visiteur peut accepter la correction ou laisser le cas à vérifier. Il choisit l’un des motifs affichés :

- « La même visite est bien enregistrée deux fois. »
- « Je veux relire le journal avant de corriger. »
- « Ce sont deux visites différentes. »

La section « Décisions enregistrées » restitue la date, l’heure, le souvenir, les totaux comparés, le choix et le motif. La décision la plus récente apparaît en premier, y compris après un rechargement de la page.

## Comment le voir

1. Ouvrir `/defis/data-detective`.
2. Consulter le classement, la règle de calcul et les visites du premier souvenir. Suivre le lien vers sa fiche pour comparer le compteur.
3. Cliquer sur « Rejouer une visite en double » et comparer les totaux avant et après correction.
4. Choisir une décision et un motif, enregistrer, puis retrouver la trace dans « Décisions enregistrées ».

## Limite connue

Les décisions sont communes à tous les visiteurs. Le serveur conserve en mémoire les 200 dernières décisions et les 50 derniers cas rejoués. Un cas est oublié après 50 rejeux supplémentaires. Un redémarrage efface les cas et les décisions.
