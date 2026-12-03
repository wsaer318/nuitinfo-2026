# Sujet national

Publié le jeudi 3 décembre 2026 à 16h39. Le document officiel est le PDF « La Nuit de l'Info
2026 - Sujet » ; ce qui suit en est un résumé.

## Énoncé officiel, résumé

Vingtième édition. Le récit : en tapant n'importe quoi dans le prompt d'une IA, on a été projeté
vingt ans dans le futur, en 2046, où l'Humanité a trouvé comment vivre et se développer de
manière intelligente, malgré des événements parfois terribles. De retour en 2026, on veut
partager ce qu'on a vu pour aider à construire cet avenir.

La mission : créer « votre musée des réussites de l'Humanité ».

- Période couverte : de 2006 à 2046. Inventions, découvertes, innovations et aventures humaines
  qui méritent d'être exposées, qu'elles viennent de savants, d'inventeurs, de collectifs ou de
  hasards heureux.
- Formes suggérées : visites guidées, salles thématiques, collections insolites, expositions
  permanentes ou éphémères.
- Contrainte narrative : les souvenirs du futur commencent déjà à s'effacer, le temps presse.
- Exigence : un musée ouvert à toutes et tous, accessible au plus grand nombre, pour
  transmettre, inspirer et donner envie de construire cet avenir.

Le sujet annonce aussi « pas un seul sujet, mais 3 : deux anciens et un nouveau ». Ce PDF est le
seul document diffusé : on répond à ce sujet-ci.

## Ce que le jury du sujet regarde

Non précisé dans le document. D'après l'énoncé : l'imagination (« faites-nous rêver »),
l'accessibilité, et la capacité à transmettre et inspirer.

## Notre concept (proposition, à valider)

**Rémanence, le musée des souvenirs du futur.** L'univers, la charte graphique et les niveaux de
la 3D sont décrits dans [UNIVERS.md](UNIVERS.md). Un visiteur parcourt des salles thématiques qui exposent des
réussites de 2006 à 2046. Celles d'avant 2026 sont réelles et sourcées ; celles d'après sont des
souvenirs rapportés du voyage, présentés comme tels.

Le ressort du site reprend la contrainte du sujet : les souvenirs s'effacent. Une pièce que
personne ne ravive se défait peu à peu. Lire une pièce ne suffit pas : il faut le geste de la
raviver, et il vaut pour tout le monde. Le musée reste donc net là où les visiteurs agissent, et
l'exposition éphémère montre les pièces en train de disparaître.

- Salles thématiques (santé, énergie, climat, espace, vivre ensemble, insolite).
- Fiche de chaque pièce : année, ce que c'est, qui l'a faite, pourquoi c'est une réussite, et si
  elle est réelle ou rapportée du futur.
- Visite guidée : un parcours chronologique de 2006 à 2046, proposé en plus de la visite libre.
- Livre d'or : à la sortie, le visiteur choisit le souvenir dont il promet de se souvenir. Pas de
  texte libre : le site est public et sans modération.
- Accessible : lisible au clavier et au lecteur d'écran, sans animation imposée, léger.

### La visite en 3D

Le musée se visite en 3D (three.js) : on avance dans le noir, et chaque souvenir est un trait de
lumière continu suspendu devant soi. L'effacement s'y voit : un souvenir oublié se défait par la
fin, comme une ligne qu'on gomme ; le visiteur le redessine en gardant le doigt posé dessus.
L'état des souvenirs est commun à tous les visiteurs : le musée est net là où l'on passe.

La 3D s'adapte à l'appareil, sur quatre niveaux, pour donner le plus grand effet que chaque
appareil peut tenir (détail dans UNIVERS.md). Quatre règles l'encadrent :

- La 3D est une vue des mêmes données que le reste. Chaque salle et chaque pièce existe aussi en
  page HTML ordinaire, complète : c'est le quatrième niveau, celui que reçoit un visiteur sans
  WebGL, au lecteur d'écran, ou qui a demandé moins d'animations.
- Le trait d'un souvenir est une suite de points tenue par le cœur. La 3D, la fiche HTML (en
  SVG) et la version terminal dessinent le même. Aucun modèle 3D à trouver, donc aucune question
  de licence.
- three.js n'est chargé que lorsqu'on entre dans la visite 3D. L'accueil reste léger.
- Cliquer sur une pièce ouvre sa fiche HTML : le contenu n'est jamais enfermé dans la scène.

## Ce qu'on ne fait pas

- Pas de comptes utilisateurs ni de connexion.
- Pas de contenu généré à la volée par une IA dans le site : les pièces sont écrites et relues.
- Pas de modèles 3D importés, pas de casque de réalité virtuelle.

La spécification détaillée se construit ensuite avec `/speckit-specify`, dans `specs/`.
