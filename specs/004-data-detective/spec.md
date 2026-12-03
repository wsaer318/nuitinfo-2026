# Data Detective

## Énoncé officiel

Résumé de l'énoncé ; l'original fait foi : https://www.nuitdelinfo.com/defis/01a22d88-5efb-7525-a26f-c1dae37cd544

- Choisir **un résultat affiché** par le site.
- L'utilisateur peut :
  1. consulter les **données sources** ou la **règle de calcul** de ce résultat ;
  2. **rejouer un cas d'incohérence** et comparer le résultat initial au résultat estimé après correction ;
  3. **accepter la correction** proposée, ou laisser l'anomalie **« à vérifier »** ;
  4. retrouver ensuite son **choix et son motif**, qui restent consultables.
- Un seul résultat et un seul contrôle suffisent.

## Ce qu'on construit

- **Le résultat choisi** : le souvenir le plus ravivé, et le nombre de ravivages de chaque souvenir.
- **La donnée source** : les visites comptées (`musee.visites()`), une ligne par ravivage accepté. Pour un souvenir, le nombre de visites doit égaler son compteur.
- **La règle de calcul**, affichée telle quelle : un ravivage accepté ajoute une visite au journal et 1 au compteur du souvenir ; la même session ne compte qu'une fois par souvenir en dix minutes.
- **Le contrôle** : une fonction pure repère deux genres d'anomalie, le `doublon` (une visite enregistrée deux fois) et le `souvenir-inconnu`, et calcule le total corrigé.
- **Le cas rejoué** : une copie de travail où une visite est enregistrée deux fois. **Le vrai journal du musée n'est jamais modifié.**
- **La décision** : `accepte` ou `a-verifier`, avec un motif choisi dans une liste (pas de texte libre : rien de tapé par un visiteur n'est montré aux autres). La liste des décisions reste consultable.
- **Où** : routes sous `/api/defis/data-detective/`, page `/defis/data-detective`, styles dans le dossier du défi (classes `dd-`). Aucun fichier hors de `src/defis/data-detective/` et de `specs/004-data-detective/`.

**Fini quand** : sur la page du défi, on voit d'où vient le chiffre, on rejoue le doublon, on compare avant et après, on décide, et la décision reste affichée.
