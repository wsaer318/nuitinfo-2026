# Rendu du défi « curl-moi ça »

Rémanence, le musée des réussites de l'Humanité de 2006 à 2046, se visite aussi au terminal :
à la même adresse, un navigateur reçoit le site, et `curl` reçoit le musée en texte sur 80
colonnes, en couleurs ANSI, sans aucune balise HTML.

Les sorties ci-dessous sont les vraies réponses du serveur (`npm run prod`, essai du
3 décembre 2026), copiées sans les codes de couleur. Elles ont été obtenues en local : l'adresse
`http://localhost:3000` y apparaît là où le site en ligne affiche sa propre adresse. Chaque
commande a répondu en moins de 0,03 seconde.

## Les commandes

```
curl -sL --max-time 10 https://remanence.51.178.84.135.nip.io/
curl -sL https://remanence.51.178.84.135.nip.io/salles
curl -sL https://remanence.51.178.84.135.nip.io/salles/explorer
curl -sL https://remanence.51.178.84.135.nip.io/souvenirs/onde-gravitationnelle-2015
curl -sL -X POST https://remanence.51.178.84.135.nip.io/souvenirs/onde-gravitationnelle-2015/raviver
curl -sL https://remanence.51.178.84.135.nip.io/ephemere
curl -sL https://remanence.51.178.84.135.nip.io/ | grep "<"
```

Sous Windows, taper `curl.exe` (et `findstr "<"` à la place de `grep "<"`).

## L'accueil (palier éliminatoire)

```
curl -sL --max-time 10 https://remanence.51.178.84.135.nip.io/
```


                                   RÉMANENCE
                Le musée des réussites de l'Humanité, 2006-2046
────────────────────────────────────────────────────────────────────────────────

  Vous revenez de 2046. Vos souvenirs s'effacent.
  Chaque réussite, de 2006 à 2046, est un trait de lumière.
  Un trait s'efface si personne ne le regarde : ravivez-le pour tout le monde.

●─●─●───●─●─●─●───●─────●─●─●───●─●───●─┼────────●─●─●─●─●─●─●─●─────●─────●───●
2006                                   2026                                 2046

  38 nets · 0 voilé · 0 presque effacé
  Le plus fragile : Le jour où ce musée a ouvert (2046)

────────────────────────────────────────────────────────────────────────────────
  Commandes

  curl -sL http://localhost:3000/salles                 les six salles
  curl -sL http://localhost:3000/salles/soigner         une salle
  curl -sL http://localhost:3000/souvenirs/IDENTIFIANT  un souvenir et son trait
  curl -sL http://localhost:3000/ephemere               les cinq plus menacés
  curl -sL -X POST http://localhost:3000/souvenirs/IDENTIFIANT/raviver

```

## Les six salles

```
curl -sL https://remanence.51.178.84.135.nip.io/salles
```


  Les six salles
────────────────────────────────────────────────────────────────────────────────

  Soigner                                                            6 souvenirs
    6 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/soigner

  Réparer la planète                                                 7 souvenirs
    7 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/reparer

  Explorer                                                           7 souvenirs
    7 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/explorer

  Relier                                                             7 souvenirs
    7 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/relier

  Habiter et nourrir                                                 5 souvenirs
    5 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/habiter

  Le cabinet des curiosités                                          6 souvenirs
    6 nets · 0 voilé · 0 presque effacé
    curl -sL http://localhost:3000/salles/cabinet

────────────────────────────────────────────────────────────────────────────────
  Retour :
    curl -sL http://localhost:3000/

```

## Une salle

```
curl -sL https://remanence.51.178.84.135.nip.io/salles/explorer
```


  Explorer
────────────────────────────────────────────────────────────────────────────────
  Des découvertes qui ont repoussé les limites de ce que nous pouvons observer.

  2012  Un saut depuis la stratosphère                                     [net]
        /souvenirs/saut-stratospherique-2012
  2013  Au fond de la grotte Rising Star                                   [net]
        /souvenirs/homo-naledi-2013
  2015  Le jour où l'on a entendu l'espace-temps                           [net]
        /souvenirs/onde-gravitationnelle-2015
  2015  Le premier expresso dans l’espace                                  [net]
        /souvenirs/expresso-espace-2015
  2019  La comète de Borissov                                              [net]
        /souvenirs/comete-borissov-2019
  2035  Un drone vole sur Titan                                            [net]
        /souvenirs/dragonfly-sur-titan-2035
  2037  La première vague entendue depuis l'espace                         [net]
        /souvenirs/premiere-vague-lisa-2037

────────────────────────────────────────────────────────────────────────────────
  Ouvrir un souvenir :
    curl -sL http://localhost:3000/souvenirs/IDENTIFIANT
  Retour :
    curl -sL http://localhost:3000/salles

```

## Un souvenir et son trait en braille

```
curl -sL https://remanence.51.178.84.135.nip.io/souvenirs/onde-gravitationnelle-2015
```


  Le jour où l'on a entendu l'espace-temps
  2015 · Livingston et Hanford, États-Unis
  Collaborations LIGO et Virgo

  Je me souviens du 14 septembre 2015 : deux faisceaux laser ont frémi, à sept
  millièmes de seconde d'écart, en Louisiane puis dans l'État de Washington.
  C'était l'écho de deux trous noirs qui fusionnaient, à plus d'un milliard
  d'années-lumière. Depuis ce jour, on n'observe plus seulement le ciel, on
  l'écoute.

                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⡄⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣄⠀⠀⠀⡞⢹⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⢤⡀⠀⠀⠀⡏⢸⡀⠀⠀⡇⢸⠀⠀⢠⡄⠀⠀⠀
                    ⣀⣀⣠⠤⠤⢤⣀⡀⠀⠀⠀⠀⣠⠖⠒⢦⡀⠀⠀⢠⠏⠀⢳⠀⠀⢰⠃⠀⡇⠀⢰⠃⠈⡇⠀⡼⠹⣄⠀⠀
                    ⠁⠀⠀⠀⠀⠀⠀⠉⠓⠒⠒⠚⠁⠀⠀⠀⠹⣄⣠⠎⠀⠀⠘⡆⠀⡜⠀⠀⢳⠀⢸⠀⠀⡇⠀⡇⠀⠈⠉⠁
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠁⠀⠀⠀⠀⠹⣴⠃⠀⠀⢸⡀⡞⠀⠀⢧⠀⡇⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣧⠇⠀⠀⢸⢰⠃⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠸⣼⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠁⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
  Une onde qui se resserre et s'amplifie, puis s'éteint : le signal mesuré,
  dont la fréquence monte de 35 à 150 hertz en deux dixièmes de seconde.

  État : net · ravivé 1 fois
  Archive : LIGO Scientific Collaboration, « Observation of gravitational
  waves from a binary black hole merger »
  https://ligo.org/science-summaries/gw150914/
────────────────────────────────────────────────────────────────────────────────
  Raviver ce souvenir pour tout le monde :
    curl -sL -X POST http://localhost:3000/souvenirs/onde-gravitationnelle-2015/raviver

  Retour à la salle :
    curl -sL http://localhost:3000/salles/explorer

```

## Raviver un souvenir (l'interaction)

```
curl -sL -X POST https://remanence.51.178.84.135.nip.io/souvenirs/onde-gravitationnelle-2015/raviver
```


  Le jour où l'on a entendu l'espace-temps

                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⡄⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⣄⠀⠀⠀⡞⢹⠀⠀⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⢠⢤⡀⠀⠀⠀⡏⢸⡀⠀⠀⡇⢸⠀⠀⢠⡄⠀⠀⠀
                    ⣀⣀⣠⠤⠤⢤⣀⡀⠀⠀⠀⠀⣠⠖⠒⢦⡀⠀⠀⢠⠏⠀⢳⠀⠀⢰⠃⠀⡇⠀⢰⠃⠈⡇⠀⡼⠹⣄⠀⠀
                    ⠁⠀⠀⠀⠀⠀⠀⠉⠓⠒⠒⠚⠁⠀⠀⠀⠹⣄⣠⠎⠀⠀⠘⡆⠀⡜⠀⠀⢳⠀⢸⠀⠀⡇⠀⡇⠀⠈⠉⠉
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠈⠁⠀⠀⠀⠀⠹⣴⠃⠀⠀⢸⡀⡞⠀⠀⢧⠀⡇⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⣧⠇⠀⠀⢸⢰⠃⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠸⣼⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠁⠀⠀⠀⠀⠀
                    ⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀⠀

  Ce souvenir est de nouveau net pour tous.
  Le musée a compté votre visite.
────────────────────────────────────────────────────────────────────────────────
  Le revoir :
    curl -sL http://localhost:3000/souvenirs/onde-gravitationnelle-2015

```

Le ravivage se voit aussitôt des deux côtés : au terminal, la fiche du souvenir affiche
`État : net · ravivé 1 fois` ; sur le site, `GET /api/memoire` (que lisent les pages et la
visite 3D) compte la même visite, enregistrée avec la provenance `terminal`. Un second ravivage
par le même visiteur dans les dix minutes répond « Ce souvenir est déjà net : vous venez de le
raviver. » et ne compte rien de plus.

## L'exposition éphémère

```
curl -sL https://remanence.51.178.84.135.nip.io/ephemere
```


  L'exposition éphémère
────────────────────────────────────────────────────────────────────────────────
  Les cinq souvenirs les plus près de s'effacer. Ravivez-les pendant qu'il est
  encore temps : chaque geste vaut pour tous les visiteurs.

  2046  Le jour où ce musée a ouvert                                       [net]
        curl -sL -X POST http://localhost:3000/souvenirs/visite-du-musee-2046/raviver

  2044  Une génération sans cancer du col                                  [net]
        curl -sL -X POST http://localhost:3000/souvenirs/generation-sans-cancer-du-col-2044/raviver

  2041  La première étincelle de fusion à ITER                             [net]
        curl -sL -X POST http://localhost:3000/souvenirs/premiere-fusion-iter-2041/raviver

  2038  La Grande Muraille verte se referme                                [net]
        curl -sL -X POST http://localhost:3000/souvenirs/grande-muraille-verte-2038/raviver

  2037  La première vague entendue depuis l'espace                         [net]
        curl -sL -X POST http://localhost:3000/souvenirs/premiere-vague-lisa-2037/raviver

────────────────────────────────────────────────────────────────────────────────
  Retour :
    curl -sL http://localhost:3000/

```

## Aucune balise HTML

```
curl -sL https://remanence.51.178.84.135.nip.io/ | grep "<"
```

Cette commande n'affiche rien : la réponse de la racine ne contient aucun `<`.

## Lien avec le sujet

Le sujet demande un musée des réussites de l'Humanité, ouvert à toutes et à tous, dont les
souvenirs s'effacent. Le terminal n'est pas une copie à part : il lit les mêmes salles, les mêmes
souvenirs et la même mémoire commune que le site. Le trait d'un souvenir est la même suite de
points au terminal (en caractères braille), dans les pages (en SVG) et dans la visite 3D. Et
raviver un souvenir depuis le terminal compte pour tout le monde : le souvenir redevient net
dans le navigateur des autres visiteurs, et l'exposition éphémère montre ceux qu'il faut sauver
en premier.
