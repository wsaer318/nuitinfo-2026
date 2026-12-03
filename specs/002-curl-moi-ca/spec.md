# Défi « curl-moi ça »

## Énoncé officiel

Résumé de l'énoncé ; l'original fait foi : https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b

- Le jury tape `curl -sL --max-time 10 https://adresse-du-site`. **À la même adresse**, un navigateur voit toujours le site ; `curl` reçoit du texte.
- Le texte tient sur **80 colonnes**, en `text/plain; charset=utf-8`. Le serveur reconnaît le client à ses en-têtes `User-Agent` et `Accept`.
- Cinq critères :
  1. **Accueil — éliminatoire** : le nom de l'application, son propos en trois lignes, la liste des commandes. Aucune balise HTML.
  2. **Parcours — 6 points** : au moins trois écrans, atteints par leur chemin, avec un vrai contenu.
  3. **Interaction — 6 points** : une action qui change un état, visible au terminal **et** sur le site web.
  4. **Panache — 6 points**.
  5. **Lien avec le sujet — 2 points**.
- Règles : chaque commande répond en moins de 10 secondes ; 80 colonnes, UTF-8 ; couleurs ANSI permises ; aucune authentification ; site en ligne jusqu'au vendredi 11 décembre ; rien de choquant.
- Le jury lit d'abord une copie enregistrée où seules les couleurs sont rendues : pas d'animation, l'écran fixe doit être soigné.

## Les écrans

`BASE` est l'adresse du site (`http://localhost:3000` en local). Chaque écran se termine par la ou les commandes à taper ensuite.

| Commande | Écran | Ticket |
|---|---|---|
| `curl -sL BASE/` | Accueil : `RÉMANENCE`, le propos en trois lignes, la frise 2006–2046, la liste des commandes | #20, #24 |
| `curl -sL BASE/salles` | Les six salles, chacune avec sa commande | #21 |
| `curl -sL BASE/salles/ID` | Une salle : ses souvenirs dans l'ordre du temps, avec leur état | #21 |
| `curl -sL BASE/souvenirs/ID` | Un souvenir : son cartel, son trait dessiné en braille, son état, la commande pour le raviver | #22 |
| `curl -sL -X POST BASE/souvenirs/ID/raviver` | Le ravivage : le souvenir redevient net pour tout le monde | #23 |
| `curl -sL BASE/ephemere` | Les cinq souvenirs les plus menacés | #24 |

Règles communes à tous les écrans :
- un navigateur (en-tête `Accept` contenant `text/html`, ou `User-Agent` contenant `Mozilla`) reçoit toujours le site ;
- aucune ligne ne dépasse 80 colonnes ; tout se lit aussi sans les couleurs ;
- raviver au terminal compte comme une visite, avec la provenance `terminal` : le compteur monte aussi sur le site web.
