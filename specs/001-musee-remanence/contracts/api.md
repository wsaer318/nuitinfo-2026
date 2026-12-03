# Contrats

Deux façons de parler au musée : les routes HTTP, pour l'interface et tout client extérieur ;
l'objet `musee`, pour le code qui tourne dans le serveur (routes du sujet et défis).

## Objet `musee` (cœur)

Créé par `creerMusee(journal, horloge)`. Passé en troisième argument à chaque défi serveur :
`(app, nom, musee) => void`.

| Membre | Rôle | Compte une visite |
|---|---|---|
| `salles` | Les six salles | non |
| `souvenirs` | Tous les souvenirs, avec leur trait | non |
| `souvenir(id)` | Un souvenir, ou rien | non |
| `memoire()` | `{ maintenant, ouvertLe, souvenirs }` | non |
| `etat(id)` | `{ nettete, etat, ravivages, dernierRavivage }` à l'instant | non |
| `raviver(id, { session, provenance })` | `{ resultat, etat }` où `resultat` vaut `accepte`, `repete`, `sature` ou `inconnu` | seulement si `accepte` |
| `visites(id?)` | Les visites comptées, toutes ou celles d'un souvenir | non |
| `plusMenaces(n)` | Les `n` souvenirs les moins nets | non |
| `promettre(id)` et `promesses()` | Livre d'or | non |

Le rendu en texte d'un trait est une fonction du cœur : `traitEnTexte(points, part, largeur,
hauteur)` renvoie des lignes de caractères braille.

## Routes HTTP

Toutes sous `/api`, en JSON. `/api/etat` existe déjà et ne change pas.

### `GET /api/memoire`

```json
{
  "maintenant": 1796323200000,
  "ouvertLe": 1796300000000,
  "souvenirs": {
    "onde-gravitationnelle-2015": { "dernierRavivage": 1796320000000, "ravivages": 4 }
  }
}
```

Un souvenir jamais ravivé a `"dernierRavivage": null` et `"ravivages": 0`. Ne compte rien.

### `GET /api/catalogue`

Les salles et les souvenirs, traits compris. Pour un client qui n'a pas le cœur sous la main.
Ne compte rien.

### `POST /api/souvenirs/:id/raviver`

En-tête facultatif `X-Session`. Corps : `{ "provenance": "pages" }` (`pages`, `visite3d`,
`terminal`, `assistant` ; `pages` par défaut).

| Réponse | Cas |
|---|---|
| 200 `{ "resultat": "accepte", "visite": "v42", "etat": { … } }` | visite comptée |
| 200 `{ "resultat": "repete", "etat": { … } }` | même session, moins de dix minutes : rien ne change |
| 404 `{ "erreur": "souvenir inconnu" }` | |
| 429 `{ "resultat": "sature" }` | limite de rythme atteinte |

### `GET /api/visites` et `GET /api/visites?souvenir=:id`

```json
{ "visites": [ { "id": "v42", "souvenir": "onde-gravitationnelle-2015", "quand": 1796320000000, "provenance": "pages" } ] }
```

Pour un souvenir donné, la longueur de la liste égale `ravivages` dans `/api/memoire` (SC-008).

### `POST /api/promesses` et `GET /api/promesses`

Corps : `{ "souvenir": ":id" }`. La lecture renvoie `{ "promesses": { ":id": 3 } }`.

## Adresses de l'interface

| Adresse | Page |
|---|---|
| `/` | Le seuil |
| `/salles/:id` | Une salle |
| `/souvenirs/:id` | La fiche d'un souvenir |
| `/visite` et `/visite?salle=:id` | La visite 3D, ou la galerie de cartels en repli |
| `/guidee` | La visite guidée |
| `/ephemere` | L'exposition éphémère |
| `/registre` | Le registre |
| `/sortie` | Ce que vous avez retenu, livre d'or |

Les identifiants de salle et de souvenir ne changent plus une fois publiés : les défis et les
liens partagés en dépendent.
