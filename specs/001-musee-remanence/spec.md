# Feature Specification: Rémanence, le musée des réussites de l'Humanité

**Feature Branch**: `001-musee-remanence`

**Created**: 2026-12-03

**Status**: Draft

**Input**: Sujet national de la Nuit de l'Info 2026 : créer « votre musée des réussites de
l'Humanité », 2006–2046, ouvert à toutes et tous, alors que les souvenirs du futur s'effacent.
Concept et univers : [docs/SUJET.md](../../docs/SUJET.md) et
[docs/UNIVERS.md](../../docs/UNIVERS.md).

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Visiter le musée, salle par salle (Priority: P1)

Un visiteur arrive sur le seuil. Il lit en une phrase où il est et ce qu'on attend de lui, voit
les six salles et l'état de chacune. Il entre dans une salle, où les souvenirs sont rangés de
2006 à 2046, et ouvre un souvenir : il lit son cartel « Je me souviens », l'année, le lieu, qui
l'a fait, voit son trait dessiné, et sait s'il s'agit d'une réussite réelle (avec sa source) ou
d'un souvenir rapporté du futur.

**Why this priority**: C'est le musée lui-même. Sans cette visite en pages ordinaires, rien
d'autre n'a de contenu à montrer, et c'est la forme que reçoit tout visiteur sans 3D, au clavier
ou au lecteur d'écran. Elle suffit à répondre au sujet.

**Independent Test**: Depuis le seuil, au clavier seul et sans 3D, atteindre une salle puis un
souvenir, lire son cartel et suivre le lien vers sa source.

**Acceptance Scenarios**:

1. **Given** un visiteur sur le seuil, **When** il regarde la page, **Then** il voit le nom du
   musée, la phrase d'accueil, les six salles nommées et, pour chacune, combien de souvenirs sont
   nets, voilés ou presque effacés.
2. **Given** un visiteur dans une salle, **When** il parcourt la liste, **Then** les souvenirs
   apparaissent dans l'ordre des années, et ceux d'après 2026 sont distingués de ceux d'avant
   autrement que par la seule couleur.
3. **Given** un souvenir d'avant 2027, **When** le visiteur ouvre sa fiche, **Then** il lit le
   cartel, l'année, le lieu, l'auteur, la mention « archive » et un lien vers la source.
4. **Given** un souvenir d'après 2026, **When** le visiteur ouvre sa fiche, **Then** il lit la
   mention « rapporté » et comprend, sans ambiguïté, que le fait n'a pas encore eu lieu.
5. **Given** un souvenir presque effacé, **When** le visiteur ouvre sa fiche, **Then** tout le
   texte reste lisible et complet.

---

### User Story 2 - Voir les souvenirs s'effacer et les raviver (Priority: P2)

Chaque souvenir a une netteté qui baisse quand personne ne le visite. Le visiteur voit l'état de
chaque souvenir (net, voilé, presque effacé) écrit en toutes lettres et dans la longueur de son
trait. Il peut raviver un souvenir : le trait se redessine en entier et le souvenir redevient net
pour tous les visiteurs.

**Why this priority**: C'est le ressort du sujet (« les souvenirs s'effacent, le temps presse »)
et ce qui distingue ce musée d'une liste de fiches. Les défis retenus s'appuient tous sur cette
action et sur cet état commun.

**Independent Test**: Raviver un souvenir voilé depuis un appareil, puis ouvrir le même souvenir
depuis un autre appareil et constater qu'il est net.

**Acceptance Scenarios**:

1. **Given** un souvenir que personne n'a ravivé depuis longtemps, **When** un visiteur l'ouvre,
   **Then** son état affiché est « voilé » ou « presque effacé » et son trait est incomplet.
2. **Given** un souvenir voilé, **When** le visiteur active le bouton « Raviver », **Then** le
   trait se redessine depuis l'endroit où il s'arrêtait, l'état devient « net » et le message
   « Ce souvenir est de nouveau net pour tous » le confirme.
3. **Given** un souvenir ravivé par un visiteur, **When** un autre visiteur charge la même fiche
   dans les cinq secondes qui suivent, **Then** il le voit net.
4. **Given** un visiteur qui a demandé moins d'animations, **When** il ravive un souvenir,
   **Then** le trait apparaît complet sans animation.
5. **Given** un souvenir réel et un souvenir rapporté laissés sans visite aussi longtemps,
   **When** on les compare, **Then** le souvenir réel garde une trace plus longue que le souvenir
   rapporté.
6. **Given** un visiteur qui ravive deux fois le même souvenir en moins de dix minutes, **When**
   on consulte le souvenir, **Then** ni le nombre de visites ni l'heure de son dernier ravivage
   n'ont changé la seconde fois, et le visiteur lit que le souvenir est déjà net.
7. **Given** un souvenir voilé, **When** un visiteur ouvre sa fiche sans rien activer, **Then**
   le souvenir reste voilé : lire ne ravive pas.
8. **Given** un musée laissé trois jours sans visiteur, **When** quelqu'un arrive sur le seuil,
   **Then** il voit un souvenir désigné, son titre, le début de son trait et l'action « Raviver
   ce souvenir pour tout le monde ».

---

### User Story 3 - Parcourir le musée en 3D, sur son appareil (Priority: P3)

Le visiteur entre dans la visite 3D : il avance dans le noir, chaque souvenir est un trait de
lumière suspendu devant lui. Il s'approche d'un souvenir, lit son cartel, le ravive en gardant le
doigt posé ou une touche enfoncée, et peut ouvrir sa fiche. Le rendu est choisi d'après son
appareil ; il peut le changer.

**Why this priority**: C'est l'effet recherché, celui qui fait rêver. Il vient après les deux
premiers parce qu'il montre les mêmes souvenirs et le même état, sous une autre forme.

**Independent Test**: Ouvrir la visite 3D sur un ordinateur, un téléphone récent et un appareil
modeste ; constater dans chaque cas un rendu fluide et la possibilité de raviver un souvenir.

**Acceptance Scenarios**:

1. **Given** un appareil capable, **When** le visiteur entre dans la visite 3D, **Then** il voit
   les souvenirs d'une salle sous forme de traits lumineux, dorés avant 2026 et cyan après.
2. **Given** un souvenir voilé dans la visite 3D, **When** le visiteur maintient l'appui dessus,
   **Then** le trait se prolonge depuis son extrémité visible tant qu'il tient, et le souvenir
   devient net une fois le trait complet. S'il relâche avant, le trait revient où il était et
   rien n'est compté.
3. **Given** un appareil qui ne tient pas la fluidité et un visiteur qui n'a pas choisi de
   niveau, **When** la visite tourne depuis quelques secondes, **Then** le rendu descend d'un
   niveau sans intervention et le visiteur en est informé.
4. **Given** un appareil sans affichage 3D, **When** le visiteur demande la visite, **Then** il
   reçoit la galerie de cartels en pages ordinaires. Un visiteur qui a demandé moins
   d'animations la reçoit aussi par défaut, mais peut entrer dans la visite 3D s'il le choisit.
5. **Given** un visiteur dans la visite 3D, **When** il choisit un autre niveau de rendu,
   **Then** le niveau change, son choix est conservé pour ses prochaines visites, et le musée ne
   le modifie plus de lui-même.
6. **Given** un souvenir dans la visite 3D, **When** le visiteur l'ouvre, **Then** il arrive sur
   la même fiche que par la visite en pages.

---

### User Story 4 - Suivre la visite guidée (Priority: P4)

Le visiteur lance la visite guidée : le musée le conduit de 2006 à 2046, s'arrête devant chaque
souvenir retenu, affiche son cartel, puis repart. Il peut mettre en pause, reprendre, passer au
suivant ou quitter.

**Why this priority**: Elle donne l'effet de la 3D à qui ne sait pas s'y déplacer et répond aux
« visites guidées » du sujet. Elle suppose les récits 1 et 3.

**Independent Test**: Lancer la visite guidée, la laisser franchir l'année 2026, la mettre en
pause, la reprendre, puis la quitter.

**Acceptance Scenarios**:

1. **Given** un visiteur sur le seuil, **When** il lance la visite guidée, **Then** le trajet
   commence en 2006 et avance sans autre action de sa part.
2. **Given** une visite guidée en cours, **When** le visiteur met en pause, **Then** le
   déplacement s'arrête jusqu'à ce qu'il reprenne.
3. **Given** une visite guidée sans 3D, **When** elle se déroule, **Then** les mêmes souvenirs
   sont présentés l'un après l'autre en pages, dans le même ordre.

---

### User Story 5 - Sauver ce qui disparaît et vérifier les chiffres (Priority: P5)

Le visiteur ouvre l'exposition éphémère : les cinq souvenirs les plus près de disparaître, qu'il
peut raviver en priorité. Il ouvre le registre : pour chaque chiffre affiché par le musée, il
voit de quelles visites il provient.

**Why this priority**: L'exposition éphémère donne une raison d'agir tout de suite ; le registre
rend le musée vérifiable. Tous deux reposent sur le récit 2.

**Independent Test**: Raviver le premier souvenir de l'exposition éphémère et constater qu'il en
sort ; retrouver cette visite dans le registre.

**Acceptance Scenarios**:

1. **Given** des souvenirs de netteté différente, **When** le visiteur ouvre l'exposition
   éphémère, **Then** il voit les cinq moins nets, du plus menacé au moins menacé.
2. **Given** au moins six souvenirs qui ne sont pas nets, **When** le visiteur ravive l'un des
   cinq de l'exposition éphémère, **Then** il quitte la liste et un autre le remplace.
3. **Given** le nombre de ravivages affiché pour un souvenir, **When** le visiteur ouvre le
   registre, **Then** il voit la liste des visites comptées (identifiant, date, heure,
   provenance) dont le total égale ce nombre.

---

### User Story 6 - Repartir avec ce qu'on a retenu (Priority: P6)

À la sortie, le visiteur voit les souvenirs qu'il a ravivés pendant sa visite, réunis en un seul
dessin, et choisit celui dont il promet de se souvenir. Le livre d'or montre, pour chaque
souvenir, combien de visiteurs ont fait cette promesse.

**Why this priority**: C'est la conclusion (« donner envie de construire cet avenir »). Le musée
est complet sans elle.

**Independent Test**: Raviver trois souvenirs, aller à la sortie, les y retrouver, en choisir un
et voir son compteur augmenter dans le livre d'or.

**Acceptance Scenarios**:

1. **Given** un visiteur qui a ravivé trois souvenirs, **When** il va à la sortie, **Then** il
   voit ces trois souvenirs et leurs traits réunis.
2. **Given** un visiteur à la sortie, **When** il choisit un souvenir et valide « Je me
   souviendrai de… », **Then** le livre d'or compte une promesse de plus pour ce souvenir.
3. **Given** un visiteur qui n'a rien ravivé, **When** il va à la sortie, **Then** le musée lui
   propose de retourner raviver un souvenir de l'exposition éphémère.

---

### Edge Cases

- Le musée n'a reçu aucun visiteur depuis plusieurs jours : tous les souvenirs sont presque
  effacés. Le seuil doit rester engageant et dire que le visiteur peut tout rallumer.
- Deux visiteurs ravivent le même souvenir au même instant : les deux voient un souvenir net,
  et deux visites sont comptées (ce sont deux visiteurs).
- Le service qui tient l'état commun ne répond pas : les salles et les fiches restent lisibles,
  l'état est annoncé comme indisponible, le bouton « Raviver » explique qu'il faut réessayer.
- Le service redémarre : la netteté des souvenirs et les visites comptées sont retrouvées.
- Un automate appelle « raviver » en boucle : les appels répétés d'un même visiteur sur un même
  souvenir ne comptent qu'une fois par période, et le musée reste utilisable par les autres.
- Le visiteur perd la 3D en cours de visite (contexte graphique perdu, onglet en arrière-plan) :
  il est ramené à la galerie de cartels, au souvenir où il se trouvait.
- Le visiteur agrandit le texte à 200 % ou utilise un écran étroit : aucune information n'est
  coupée ni masquée.
- Une source citée n'est plus en ligne : la fiche garde la référence écrite (titre, organisme,
  date de consultation), pas seulement le lien.

## Requirements *(mandatory)*

### Functional Requirements

**Le contenu**

- **FR-001**: Le musée DOIT présenter six salles : Soigner, Réparer la planète, Explorer,
  Relier, Habiter et nourrir, Le cabinet des curiosités.
- **FR-002**: Chaque salle DOIT exposer au moins cinq souvenirs, datés entre 2006 et 2046, dont
  au moins un réel et au moins un rapporté. Sur l'ensemble du musée, les années 2006 et 2046
  DOIVENT être représentées.
- **FR-003**: Chaque souvenir DOIT avoir un identifiant stable, un titre, une année, un lieu, un
  auteur (personne, équipe ou organisme), un cartel de trois phrases au plus commençant par « Je
  me souviens », et un trait qui lui est propre. Le cartel DOIT dire le fait, un détail concret,
  et ce que la réussite a changé pour quelqu'un.
- **FR-004**: Un souvenir daté de 2006 à 2026 DOIT décrire un fait réel et citer sa source
  (référence écrite et lien).
- **FR-005**: Un souvenir daté de 2027 à 2046 DOIT porter la mention « rapporté » partout où il
  apparaît, et ne DOIT jamais être présenté comme un fait établi.
- **FR-006**: Le contenu des souvenirs DOIT être écrit et relu par l'équipe ; rien n'est généré
  au moment de la visite.

**La visite en pages**

- **FR-007**: Le seuil DOIT afficher le nom du musée, la phrase d'accueil, les six salles et,
  pour chacune, la répartition de ses souvenirs par état.
- **FR-008**: Une salle DOIT lister ses souvenirs dans l'ordre chronologique, avec pour chacun
  son titre, son année, son état et son trait.
- **FR-009**: Chaque salle et chaque souvenir DOIT avoir sa propre adresse, qu'on peut partager
  et ouvrir directement.
- **FR-010**: La fiche d'un souvenir DOIT afficher tout son contenu quel que soit son état.

**L'effacement et le ravivage**

- **FR-011**: Chaque souvenir DOIT avoir une netteté qui diminue avec le temps écoulé depuis son
  dernier ravivage, et un état qui en découle : net, voilé, presque effacé.
- **FR-012**: La netteté d'un souvenir réel NE DOIT PAS descendre aussi bas que celle d'un
  souvenir rapporté.
- **FR-013**: La netteté DOIT être la même pour tous les visiteurs au même instant.
- **FR-014**: L'état d'un souvenir DOIT être indiqué par un mot et par la longueur de son trait,
  jamais par la couleur seule.
- **FR-015**: Un visiteur DOIT pouvoir raviver un souvenir par un bouton ordinaire, utilisable
  au clavier et annoncé aux lecteurs d'écran.
- **FR-016**: Raviver un souvenir DOIT lui rendre sa netteté entière et compter une visite.
  Consulter un souvenir NE DOIT PAS le raviver : seul un geste explicite change l'état.
- **FR-017**: Un ravivage répété par la même session sur le même souvenir en moins de dix
  minutes NE DOIT changer ni le nombre de visites ni l'heure du dernier ravivage. Le musée DOIT
  en outre limiter le rythme des ravivages acceptés, quelle que soit la session.
- **FR-018**: Chaque visite comptée DOIT être enregistrée avec un identifiant stable, sa date,
  son heure, le souvenir concerné et sa provenance (visite en pages, visite 3D, terminal,
  assistant), sans donnée permettant d'identifier une personne.
- **FR-019**: D'autres clients que l'interface du musée DOIVENT pouvoir lire le catalogue (salles
  et souvenirs, par identifiant), lire l'état commun, lire les points ordonnés d'un trait, et
  raviver un souvenir, avec le même effet et le même comptage. Aucune lecture ne compte de
  visite. Un ravivage DOIT répondre s'il a été accepté ou s'il répète un ravivage récent.
- **FR-020**: L'heure du dernier ravivage de chaque souvenir et les visites comptées DOIVENT
  survivre à un redémarrage du service ; la netteté se recalcule à l'heure courante.

**Le trait**

- **FR-021**: Le trait d'un souvenir DOIT être une donnée unique, décrite une seule fois, dont
  découlent ses affichages : en volume dans la visite 3D, en dessin dans les pages, et en texte.
- **FR-022**: Un trait incomplet DOIT toujours montrer son début : l'effacement retire la fin.
- **FR-023**: Chaque dessin de trait DOIT avoir une description textuelle de ce qu'il évoque.

**La visite 3D**

- **FR-024**: Le musée DOIT proposer une visite 3D où l'on se déplace entre les souvenirs d'une
  salle et d'une salle à l'autre, au clavier et à la souris, ou au toucher.
- **FR-025**: La visite 3D DOIT exister en trois niveaux de rendu (grand spectacle, fluide,
  diorama), le quatrième niveau étant la galerie de cartels en pages.
- **FR-026**: Le musée DOIT choisir le niveau d'après l'appareil et le baisser si la fluidité
  mesurée est insuffisante. Le visiteur DOIT pouvoir en changer à tout moment ; un niveau choisi
  par le visiteur l'emporte sur le choix automatique et n'est plus modifié par le musée.
- **FR-027**: Dans la visite 3D, le visiteur DOIT pouvoir raviver un souvenir par un appui
  maintenu jusqu'à ce que le trait soit complet, et ouvrir sa fiche. Un appui relâché trop tôt
  ne change rien.
- **FR-028**: La visite 3D NE DOIT être chargée que lorsque le visiteur la demande.
- **FR-029**: Un visiteur qui a demandé moins d'animations DOIT recevoir la galerie de cartels
  par défaut, et pouvoir choisir la visite 3D s'il le souhaite.

**La visite guidée, l'exposition éphémère, le registre, la sortie**

- **FR-030**: La visite guidée DOIT conduire le visiteur de 2006 à 2046 sans action de sa part,
  avec pause, reprise, passage au suivant et sortie.
- **FR-031**: La visite guidée DOIT exister aussi sans 3D.
- **FR-032**: L'exposition éphémère DOIT montrer les cinq souvenirs les moins nets, recalculés à
  chaque affichage. À netteté égale, passent d'abord les souvenirs rapportés, puis les années les
  plus lointaines. Le seuil DOIT proposer de raviver le premier d'entre eux.
- **FR-033**: Le registre DOIT montrer, pour le nombre de ravivages de chaque souvenir et pour le
  classement qui en découle, les visites comptées dont ils proviennent. Les états, qui dépendent
  de l'heure, et les promesses n'en relèvent pas.
- **FR-034**: La sortie DOIT montrer les souvenirs ravivés par le visiteur pendant sa visite ;
  cette liste reste sur son appareil.
- **FR-035**: Le visiteur DOIT pouvoir choisir un souvenir dont il promet de se souvenir ; le
  livre d'or affiche le nombre de promesses par souvenir. Aucun texte libre n'est publié.

**Ouvert à toutes et tous**

- **FR-036**: Tout contenu et toute action DOIVENT être accessibles sans 3D, au clavier seul et
  au lecteur d'écran.
- **FR-037**: Les textes DOIVENT respecter un contraste d'au moins 4,5 pour 1 sur leur fond.
- **FR-038**: Aucune animation NE DOIT être imposée à un visiteur qui en a demandé moins.
- **FR-039**: Le musée NE DOIT charger aucune ressource depuis un autre site.
- **FR-040**: Le musée NE DOIT demander ni compte, ni connexion, ni donnée personnelle.

### Key Entities

- **Salle** : un thème du musée. Nom, phrase de présentation, liste ordonnée de souvenirs.
- **Souvenir** : une réussite exposée. Titre, année, lieu, auteur, cartel, nature (archive ou
  rapporté), source si archive, trait, salle d'appartenance.
- **Trait** : le dessin d'un souvenir, d'un seul tenant, et la description de ce qu'il évoque.
- **Netteté** : pour chaque souvenir, la date de son dernier ravivage, d'où l'on calcule sa
  netteté et son état à tout instant.
- **Visite comptée** : un ravivage retenu. Date, heure, souvenir, provenance.
- **Promesse** : le choix d'un souvenir par un visiteur à la sortie. Date, souvenir.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Depuis le seuil, la fiche d'un souvenir s'atteint en trois activations (liens ou
  boutons) au plus.
- **SC-002**: Le musée expose au moins trente souvenirs répartis dans six salles ; chaque
  souvenir d'avant 2027 cite une source relue par l'équipe.
- **SC-003**: La totalité des salles, des souvenirs et des actions livrées est utilisable au
  clavier seul et au lecteur d'écran, sans 3D, dans un ordre de parcours logique.
- **SC-004**: Une fiche chargée par un autre visiteur moins de cinq secondes après un ravivage
  montre le souvenir net.
- **SC-005**: Cache vide, avec le profil « 4G lente » des outils du navigateur, le titre, les six
  salles et la première action du seuil sont affichés en moins de trois secondes.
- **SC-006**: Sur les trois catégories d'appareils essayées (ordinateur avec carte graphique,
  téléphone récent, appareil modeste), la visite 3D tient au moins trente images par seconde,
  ou descend d'un niveau en moins de cinq secondes.
- **SC-007**: Après un redémarrage du service, puis après un redéploiement sur l'hébergement
  retenu, l'heure du dernier ravivage de chaque souvenir et la liste des visites comptées sont
  inchangées.
- **SC-008**: Pour chaque souvenir, le nombre de ravivages affiché égale le nombre de visites que
  le registre liste pour lui.
- **SC-009**: Devant un musée laissé trois jours sans visite (horloge simulée), une personne qui
  découvre le site ravive un souvenir en moins d'une minute, puis sait dire qui verra le
  changement.

## Assumptions

- **Vitesse d'effacement** : les jurys passent dans les jours qui suivent la Nuit, un par un. Un
  souvenir ravivé reste net douze heures, puis voilé jusqu'à trois jours, puis presque effacé :
  le passage d'un jury se voit encore quand le suivant arrive. Le trait raccourcit de façon
  continue entre ces bornes. Ces durées sont un réglage.
- **Point de départ** : un souvenir jamais ravivé est daté de la mise en ligne du musée. Aucune
  visite n'est inventée pour garnir le musée.
- **Plancher** : un souvenir réel garde au moins un cinquième de son trait ; un souvenir rapporté
  n'en garde que le début, assez pour être reconnu.
- **2026** : un souvenir daté de 2026 est une archive, en or.
- **Même visiteur** : l'unité observable est la session anonyme d'un appareil, pas la personne.
  Aucun identifiant durable n'est conservé.
- **Souvenirs douteux** : ils relèvent du défi « Bug dans la matrice ». Le cartel exact de chaque
  souvenir reste la référence ; le défi y superpose ses anomalies, leur explication et le
  signalement, dans sa propre spécification.
- **Mesure de référence** : dès la première salle en 3D, on garde une mesure (octets chargés,
  images par seconde, appareil et niveau notés) pour le défi GreenSkill.
- **Ordre de coupe**, si le temps manque : le récit 6, puis le récit 4, puis la page du registre
  et celle de l'exposition éphémère (en gardant le journal des visites et la proposition du
  seuil), puis les effets de la 3D (profondeur de champ, poussière, reflets), puis le nombre de
  souvenirs, jusqu'à douze : un réel et un rapporté par salle. La relecture des sources ne se
  coupe pas.
- **Livre d'or sans texte libre** : le site est public et sans modération ; le visiteur choisit
  un souvenir au lieu d'écrire. Un texte libre demanderait une relecture avant publication.
- **Langue** : le musée est en français.
- **Défis** : la version terminal, le serveur pour assistants, le contrôle des données, les
  souvenirs douteux et le skill d'éco-conception ont chacun leur spécification. Celle-ci leur
  fournit FR-018, FR-019, FR-021 et FR-033.
- **Hors périmètre** : comptes, contenu généré à la volée, modèles 3D importés, réalité
  virtuelle, son.
- **Ordre de livraison** : d'abord une tranche complète sur deux souvenirs, un réel et un
  rapporté, du seuil jusqu'au ravivage vu sur un second appareil ; ensuite les six salles ; puis
  les récits dans l'ordre P3 à P6. Lire l'état fait partie du récit 1, le changer du récit 2.
