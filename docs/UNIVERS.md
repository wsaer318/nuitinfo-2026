# Univers et charte graphique

Proposition du 3 décembre, 17h45. À valider avant la spécification.

## Le nom : Rémanence

Une rémanence est ce qui reste d'une image après qu'elle a disparu : la trace d'une lampe qu'on
agite dans le noir, le point clair qu'on voit encore les yeux fermés. C'est la situation du
sujet : on revient de 2046 avec des souvenirs qui s'effacent, et le musée est ce qu'on arrive à en
retenir.

- Nom : **Rémanence**
- Sous-titre : le musée des réussites de l'Humanité, 2006–2046
- Phrase d'accueil : « Vous revenez de 2046. Vos souvenirs s'effacent. Aidez-nous à les garder. »

## L'idée directrice : un souvenir est un trait de lumière

Le musée n'expose pas des objets. Il expose des **traces**. Chaque réussite est dessinée d'un seul
trait continu de lumière, suspendu dans le noir, comme une photographie en pose longue. C'est la
seule règle de forme du musée, et tout en découle.

| Ce que fait le musée | Ce que ça devient avec la règle du trait |
|---|---|
| Montrer une réussite | Un trait qui l'évoque sans la copier : le signal d'une onde gravitationnelle, la spirale d'un expresso en apesanteur, le profil d'une voile |
| Oublier | Le trait se défait par la fin, comme une ligne qu'on gomme |
| Raviver | Le visiteur garde le doigt posé (ou la touche Espace) : le trait se redessine tant qu'il tient. C'est une **pose longue**. Un bouton ordinaire fait la même chose |
| Exister sans 3D | Le même trait, tracé en SVG dans la fiche HTML |
| Exister sans écran graphique | Le même trait, en caractères braille dans un terminal de 80 colonnes |

Le trait est une donnée du cœur (`src/core`) : une suite de points dans un cube, écrite par une
petite formule propre à chaque souvenir (hélice, spirale, onde, orbite, contour). Les trois
affichages lisent ces points. Aucune image, aucun modèle, aucune ressource à licencier.

Pourquoi cette règle plutôt qu'une galerie de tableaux : elle rend le musée reconnaissable en une
seconde, elle fait de l'effacement un geste visible et non un filtre flou, et elle garantit que
le terminal et le lecteur d'écran visitent le même musée que la carte graphique.

## Le récit

| Élément | Dans l'univers |
|---|---|
| Le visiteur | Un voyageur de retour, comme nous |
| Une pièce exposée | Un **souvenir** : une réussite, datée, attribuée, expliquée, et son trait |
| Hier, 2006–2026 | Des réussites réelles. Elles ont une **archive** (leur source) : leur trait peut pâlir, jamais disparaître |
| Demain, 2027–2046 | Des souvenirs rapportés du voyage, signalés comme tels. Ils n'ont pas d'archive : ils ne tiennent que parce qu'on s'en souvient |
| L'état d'un souvenir | **Net**, **voilé**, puis **presque effacé** si personne ne le visite |
| Lire un souvenir | Ne change rien : on peut tout lire sans rien toucher |
| **Raviver** un souvenir | Un geste voulu, qui vaut pour tout le monde |
| La visite guidée | Un trajet de 2006 à 2046, caméra sur rails |
| L'exposition éphémère | Les souvenirs en train de disparaître, à sauver en priorité |

La différence entre hier et demain est le propos du musée : le passé est sauvé par ses archives,
le futur ne l'est que par ceux qui y tiennent. Raviver un souvenir de 2040, c'est dire qu'on veut
que ça arrive.

### La mémoire est commune

L'état des souvenirs est le même pour tout le monde : il est tenu par le serveur. Le musée est
net là où les visiteurs agissent, et s'efface ailleurs. Tout ravivage compte, d'où qu'il vienne :
depuis la visite 3D, depuis une fiche, depuis un terminal, ou par un assistant qui agit pour
quelqu'un. Un visiteur qui arrive après trois jours sans personne trouve un musée presque éteint.
Le seuil lui désigne alors un souvenir, son début de trait, et l'action « Raviver ce souvenir pour
tout le monde » : c'est lui qui rallume le musée, et le jury aussi.

Un souvenir ravivé reste net douze heures, puis voilé jusqu'à trois jours. Le passage d'un
visiteur se voit donc encore quand le suivant arrive.

L'effacement ne retire jamais d'information à qui la demande. La fiche d'un souvenir presque
effacé reste complète ; ce qui change, c'est ce que le musée montre de lui-même, et dans quel
ordre. La vitesse d'effacement se règle à la spécification.

### Les cartels : « Je me souviens »

Chaque cartel est écrit à la première personne et commence par « Je me souviens », en hommage au
livre de Georges Perec (1978), fait de courts souvenirs partagés par toute une époque. Trois
phrases au plus : le fait, le détail qu'on n'oublie pas, ce que ça a changé. Puis la ligne de
relevé, en chasse fixe : année, lieu, qui, et « archive » (avec la source) ou « rapporté ».

Dans la visite 3D, le cartel d'un souvenir voilé perd des mots ; ils reviennent pendant la pose
longue. Le texte complet reste toujours disponible dans la fiche.

Le ton est celui de quelqu'un qui raconte ce qu'il a vu : phrases courtes, faits, de l'optimisme
sans naïveté (le sujet parle d'« évènements parfois terribles »). On vouvoie le visiteur.

### Les souvenirs douteux

La mémoire invente. Quelques cartels contiennent un détail faux : une date impossible, deux
cartels qui se contredisent, un trait qui ne correspond pas à son titre. Le musée l'annonce à
l'entrée sans dire lesquels. Qui en repère un peut le signaler, et le registre garde la trace de
chaque signalement.

## Le plan du musée

| Lieu | Ce qu'on y trouve |
|---|---|
| Le seuil | L'accueil. Le musée tel qu'il est en ce moment : ce qui brille, ce qui s'éteint |
| Soigner | Santé, médecine, handicap |
| Réparer la planète | Énergie, climat, océans, biodiversité |
| Explorer | Espace, grands fonds, science fondamentale |
| Relier | Numérique, savoirs partagés, vivre ensemble |
| Habiter et nourrir | Villes, agriculture, eau, matériaux, transports |
| Le cabinet des curiosités | L'insolite : concours Lépine, hasards heureux, inventions d'un seul |
| L'exposition éphémère | Les cinq souvenirs les plus près de disparaître, recalculés en continu |
| Le registre | Le livre du conservateur : d'où vient chaque chiffre affiché, les visites comptées, les anomalies signalées |
| La sortie | « Ce que vous avez retenu » : les traits que vous avez ravivés, réunis en une constellation, et une phrase à laisser au livre d'or |

Cinq à six souvenirs par salle : une trentaine de pièces bien écrites valent mieux qu'une
centaine de lignes creuses. Dans chaque salle, les souvenirs sont rangés dans le temps : on entre
par 2006, on sort par 2046, et la lumière passe de l'or au cyan en franchissant 2026.

Comme tout musée, celui-ci peut avoir un café et une boutique. Ils n'existent que si les défis
correspondants sont retenus (voir `DEFIS.md`).

### Phosphène, le guide

Un phosphène est la tache claire qu'on voit en fermant les yeux. C'est le nom du guide : un point
de lumière qui précède le visiteur pendant la visite guidée et dessine les traits devant lui. Il
n'existe en tant que personnage que si le défi de la mascotte est retenu ; sinon il reste le
curseur lumineux de la visite guidée.

## Clins d'œil aux porteurs de défis

Règle : aucun logo, aucun nom de marque en décor, aucun slogan. Un porteur se reconnaît parce
qu'une pièce **vraie** du musée parle de son métier, de sa ville ou de son histoire, et que cette
pièce mériterait sa place même s'il n'existait pas. Trois moyens, du plus discret au moins
discret :

1. **Le choix des pièces.** Parmi les réussites réelles, on retient celles qui touchent au
   terrain d'un porteur.
2. **Le vocabulaire.** La mécanique du défi reprend un mot du métier, employé à sa place.
3. **Le lieu.** Le relevé d'un cartel nomme une ville.

Un jury ne note que son défi. Ces pièces ne sont donc pas un argument : elles donnent à celui qui
visite le sentiment que le musée parle aussi de lui. Elles restent dans le musée même si le défi
du porteur n'est pas retenu.

| Porteur | Ce qu'il reconnaîtra | Moyen | Source |
|---|---|---|---|
| Litha Espresso | Salle Explorer, 2015 : le premier expresso bu en apesanteur, dans une tasse imprimée en 3D | Pièce | Rouverte |
| Litha, CESI Saint-Nazaire | Salle Réparer la planète, 2025 : un cargo traverse l'Atlantique sous des voiles rigides dessinées à Saint-Nazaire. Le premier fait venir son café par cargo à voile, le second y a son campus | Pièce, lieu | Rapportée, dates de livraison à relire |
| Lasergame Evolution | Salle Explorer, 2015 : deux faisceaux laser entendent deux trous noirs fusionner. Le trait de la pièce est le signal lui-même | Pièce | Rouverte |
| Getlink | Salle Relier, 2022 : un câble de 52 km posé dans le tunnel relie les réseaux électriques de deux pays | Pièce | Rouverte |
| Decathlon | Salle Soigner, 2020 : un masque de plongée du commerce devient une aide respiratoire d'urgence grâce à une valve imprimée en 3D. Le cartel précise que ce n'était pas un dispositif médical | Pièce | Rapportée, à rouvrir |
| Salvia Développement | Salle Habiter et nourrir, 2007 : la Finlande donne d'abord un logement, sans condition. Le métier de Salvia est le logiciel des bailleurs sociaux | Pièce | Rapportée |
| myDiL | Cabinet des curiosités, 2008 : une imprimante 3D libre imprime les pièces de sa propre copie. Et le mnémomètre est présenté comme un prototype de fablab | Pièce, vocabulaire | Rapportée |
| CGI | Salle Relier, 2008 : la règle commune qui rend le web lisible par tous. C'est aussi la règle que ce musée s'impose | Pièce | Rapportée |
| Cyberg | Salle Explorer : un saut depuis un ballon à 39 km d'altitude, dont le cartel rappelle que le premier ballon s'est élevé à Annonay en 1783 | Lieu | Rapportée |
| BGH Experts & Conseils | Le registre parle la langue des comptables : chaque visite est une écriture, chaque source une pièce justificative, le contrôle un rapprochement | Vocabulaire | Activité du cabinet rapportée par des annuaires |
| Toyota | Signaler un souvenir douteux s'appelle « tirer le cordon » : n'importe quel visiteur peut arrêter la ligne, comme avec l'andon d'une usine | Vocabulaire | Rapportée |
| Othila Academy | La version terminal s'apprend en la pratiquant : chaque écran se termine par la commande suivante à taper. Le mot « héritage », sens du nom de l'école, figure dans l'accueil | Vocabulaire | Rapportée |

« Rouverte » : j'ai relu la page source moi-même. « Rapportée » : relevée par la recherche, pas
encore relue. Une pièce rapportée est relue avant d'être écrite dans le musée.

À ne pas faire : dessiner la rune dont Othila tire son nom. Elle a été récupérée par des
mouvements racistes ; le mot suffit.

## Couleurs

Le site et ses défis prennent les couleurs de l'édifice : le marbre, l'ivoire et l'or des salles.
Les panneaux posés sur la scène et les pages partagent la même palette. Les contrastes
ci-dessous sont calculés, pas estimés.

### Thème du marbre (le site par défaut, la scène et les défis)

| Nom | Valeur | Rôle | Contraste sur Ivoire / Marbre |
|---|---|---|---|
| Marbre | `#EFE6D6` | Fond des pages | |
| Ivoire | `#FBF6EC` | Panneaux, cartels | |
| Encre brune | `#2A1F14` | Texte principal | 14,9 / 13,0 |
| Taupe | `#5F4E3B` | Texte secondaire | 7,4 / 6,4 |
| Or bruni | `#8A5A00` | Accent, traits d'avant 2026 | 5,5 / 4,8 |
| Sarcelle | `#00666E` | Traits d'après 2026 | 6,2 / 5,4 |
| Violet | `#5B3FC4` | Souvenirs voilés | 6,6 / 5,7 |
| Rouge | `#A3261A` | Presque effacé, erreurs | 6,8 / 6,0 |
| Or | `#E0B046` | Aplats : boutons, points ; texte en encre dessus (8,9) | |

### Thème nocturne (l'ancien thème par défaut, gardé pour mémoire)

| Nom | Valeur | Rôle | Contraste sur Nuit |
|---|---|---|---|
| Nuit | `#0B1026` | Fond | |
| Encre | `#141B3D` | Surfaces, cartels | |
| Papier | `#F4F1EA` | Texte principal | 16,7 |
| Brume | `#A8B2D1` | Texte secondaire | 8,9 |
| Lueur | `#FFD166` | Hier : les traits d'avant 2026, et ce qu'on peut activer | 13,0 |
| Aurore | `#5CE1E6` | Demain : les traits d'après 2026 | 12,0 |
| Rémanence | `#B79CFF` | L'effacement : souvenirs voilés | 8,3 |
| Alerte | `#FF8A7A` | Presque effacé, erreurs | 8,2 |

### Thème clair (les fiches à lire, l'impression)

| Nom | Valeur | Rôle | Contraste sur Papier |
|---|---|---|---|
| Papier | `#F4F1EA` | Fond | |
| Encre | `#141B3D` | Texte principal | 14,8 |
| Ardoise | `#4A5378` | Texte secondaire | 6,6 |
| Bleu de lien | `#1F4FD8` | Liens | 5,9 |
| Or foncé | `#8A5A00` | Accent, traits d'avant 2026 | 5,3 |
| Violet foncé | `#5B3FC4` | Souvenirs voilés | 6,3 |

L'état d'un souvenir n'est jamais porté par la couleur seule : il est aussi écrit (« net »,
« voilé », « presque effacé ») et visible dans la longueur du trait.

## Typographie

Aucune police téléchargée depuis un tiers. Trois familles, prises sur l'appareil du visiteur :

| Usage | Pile de polices |
|---|---|
| Titres, « Je me souviens » | `"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif` |
| Texte | `system-ui, "Segoe UI", Roboto, sans-serif` |
| Relevés, dates, version terminal | `ui-monospace, "Cascadia Code", Consolas, monospace` |

Les titres en sérif donnent le ton du récit ; les relevés en chasse fixe rappellent qu'on
manipule des notes prises pendant un voyage.

## La visite en 3D

### Direction artistique

- Le noir d'abord. Pas de murs décorés, pas de cadres : un sol sombre qui reflète, et des traits
  de lumière suspendus à hauteur de regard. Ce qui éclaire la salle, ce sont les souvenirs.
- Un souvenir net est un trait plein, épais, qui éclaire le sol sous lui. Voilé, il s'amincit et
  sa fin manque. Presque effacé, il n'en reste que le début et quelques points.
- La pose longue est le moment fort : le trait se redessine depuis l'endroit où il s'était
  arrêté, la salle s'éclaire d'un cran, le cartel retrouve ses mots.
- En traversant 2026, la lumière passe de l'or au cyan. Le visiteur sent le moment où il quitte
  ce qui est arrivé pour ce qui reste à faire.

### Quatre niveaux, selon l'appareil

Le site choisit le niveau au chargement, puis mesure la fluidité pendant deux secondes et monte
ou descend d'un cran. Le visiteur peut toujours changer de niveau lui-même.

| Niveau | Pour quel appareil | Ce qu'on voit |
|---|---|---|
| Grand spectacle | Ordinateur avec carte graphique | Traits en volume avec halo, reflets au sol, profondeur de champ, poussière lumineuse le long des traits |
| Fluide | Téléphone récent, portable sans carte dédiée | Mêmes traits, sans effets d'image ni reflets, définition réduite |
| Diorama | Appareil modeste, économie de données ou d'énergie | Une salle à la fois, scène fixe qu'on fait pivoter, 30 images par seconde |
| Galerie de cartels | Pas de WebGL, lecteur d'écran, animations réduites demandées | Les mêmes salles et souvenirs en pages HTML, traits en SVG |

Signaux lus au chargement : présence de WebGL 2, nom de la carte graphique, mémoire et nombre de
cœurs annoncés, écran tactile, économie de données, préférence pour moins d'animations.

Un trait coûte peu à afficher : c'est ce qui permet de garder la même scène du premier au
troisième niveau, en ne retirant que les effets.

### Se déplacer

| Appareil | Commandes |
|---|---|
| Clavier et souris | Flèches ou ZQSD pour avancer, souris pour regarder, Entrée pour ouvrir un souvenir, Espace maintenue pour le raviver |
| Tactile | Toucher le sol pour avancer, glisser pour regarder, toucher un souvenir pour l'ouvrir, doigt posé pour le raviver |
| Tous | La visite guidée : la caméra suit un trajet toute seule, on met en pause quand on veut |

La visite libre est l'entrée. La visite guidée est proposée dès le seuil : elle donne l'effet
recherché sans savoir se déplacer en 3D, et elle répond aux « visites guidées » du sujet.
