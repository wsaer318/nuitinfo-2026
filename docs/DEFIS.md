# Défis

Cinq défis au maximum, à choisir **avant 21h30** le jeudi 3 décembre.

## Défis retenus

Décidé le 3 décembre à 18h10 : les rangs 1 à 5 du vivier. **À inscrire sur le site officiel avant
21h30.**

| Défi | Porteur | Nature | Responsable | Ticket | Spécification | État | Rendu déposé |
|---|---|---|---|---|---|---|---|
| curl-moi ça | Othila Academy | Changement transversal (réponse de `/`) | JohanneNz | [3](https://github.com/wsaer318/nuitinfo-2026/issues/3) | `specs/002-curl-moi-ca/` | à spécifier | |
| IA qu'à demander | Cyberg | Module autonome (serveur) | wsaer318 | [4](https://github.com/wsaer318/nuitinfo-2026/issues/4) | `specs/003-ia-qu-a-demander/` | à spécifier | |
| Data Detective | BGH Experts & Conseils | Module autonome ; le comptage des visites est dans le cœur | Reve-Kemy | [5](https://github.com/wsaer318/nuitinfo-2026/issues/5) | `specs/004-data-detective/` | à spécifier | |
| Bug dans la matrice | CESI Saint-Nazaire | Changement transversal (contenu des souvenirs) | Coumbauca | [6](https://github.com/wsaer318/nuitinfo-2026/issues/6) | `specs/005-bug-dans-la-matrice/` | à spécifier | |
| GreenSkill | Salvia Développement | Livrable externe | sallkhadija633-prog | [7](https://github.com/wsaer318/nuitinfo-2026/issues/7) | `specs/006-greenskill/` | à spécifier | |

États possibles : à spécifier, en cours, à vérifier, terminé, abandonné. Responsables fixés le
3 décembre à 20h50. Si la répartition change, les tickets du dépôt GitHub font foi : mettre ce
tableau à jour ensuite. Les tickets du musée (pages, contrôles, mise en ligne) sont sur le
[tableau de suivi](https://github.com/users/wsaer318/projects/4).

Premier remplaçant si l'un des cinq tombe avant 21h30 : Ctrl+Alt+Lab.

## Vivier examiné

Proposé le 3 décembre à 18h. L'ordre est celui de la recommandation : les premiers s'intègrent
quelle que soit la forme finale du musée, parce qu'ils lisent le cœur ou qu'ils sont indépendants
de l'affichage. « Équipes » : inscrits relevés à 17h10.

| Rang | Défi | Porteur | Lot | Équipes | Dans Rémanence | Coût | Ce qu'il exige de particulier |
|---|---|---|---|---|---|---|---|
| 1 | curl-moi ça | Othila Academy | 100 € | 3 | Le musée au terminal : le seuil, les salles, un souvenir avec son trait en caractères braille, et `raviver`. Chaque écran finit par la commande suivante à taper | Moyen | La racine change de réponse selon le client : changement transversal. Site en ligne jusqu'au 11 décembre |
| 2 | IA qu'à demander | Cyberg | 600 € | 9 | Serveur MCP : parcourir les salles, chercher un souvenir, le raviver. Un assistant qui visite pour quelqu'un compte comme un visiteur | Moyen | Transport HTTP, sécurité et résistance à l'injection : c'est là que se joue le classement |
| 3 | Data Detective | BGH Experts & Conseils | 300 € | 2 | Le registre : « souvenir le plus ravivé ». On voit les visites comptées, on rejoue une visite enregistrée deux fois, on accepte la correction ou on la refuse avec un motif | Moyen | Aucun. Le moins disputé |
| 4 | Bug dans la matrice | CESI Saint-Nazaire | 200 € | 3 | Les souvenirs douteux : la mémoire invente, quelques cartels portent un détail faux | Faible | Un document qui liste chaque incohérence : numéro, description, endroit, intention |
| 5 | GreenSkill | Salvia Développement | 600 € | 6 | Un skill qui mesure et réduit le coût du code du musée ; les quatre niveaux de la 3D en sont le terrain d'essai | Faible à moyen | Livrable hors site. Aucun fichier du site touché |
| 6 | Ctrl+Alt+Lab | myDiL (EPSI Lille) | à relever | 2 | Le mnémomètre : un capteur imaginaire posé dans chaque salle, qui mesure sa netteté en direct, alerte sous un seuil, avec le bouton « Simuler un dépassement » | Faible | Aucun. Les mesures sont celles du musée, pas des nombres au hasard |
| 7 | Faire revenir une mascotte d'antan | CESI Arras | à relever | 6 | Phosphène, le point de lumière qui guide la visite : il réagit à la salle, à l'état du souvenir, à l'inactivité | Moyen | Cinq exigences, dont un réglage d'intrusion mémorisé et l'accessibilité |
| 8 | Litha Coffee Loading | Litha Espresso Chartres | à relever | 5 | Le café du musée : l'écran d'attente pendant que la visite 3D se charge | Moyen | Paquet npm publié, documentation, démonstration en ligne : il faut un compte npm |
| 9 | Développez façon TPS | Toyota Motor Manufacturing France | à relever | 11 | Rien dans le site : c'est la façon de travailler. Dans le musée, signaler un souvenir douteux s'appelle « tirer le cordon » | Moyen | Dépôt GitHub public, SonarCloud, `main` protégée, 20 commits, couverture. Modifie notre mise en ligne |
| 10 | La Description Produit Caméléon | Decathlon Digital | 300, 200 ou 100 € | à relever | La boutique du musée | Moyen | Données JSON de produits fournies : l'intégration au musée reste artificielle |

Écartés d'emblée : All in (14 équipes, mécanique de casino étrangère au musée), Dédale (un
labyrinthe avec portes, scores et classements : un second site), Mission sous la Manche (mode hors
ligne et événements, lot en goodies).

### Pourquoi les rangs 1 à 5

Les trois premiers partagent un seul travail : l'action « raviver » et la mémoire commune, déjà
nécessaires au sujet. Le quatrième est du contenu. Le cinquième ne touche pas au site.

## Comment choisir

1. À 16h39, ouvre la page de chaque défi candidat : les **éléments attendus** et le **lot** n'y
   apparaissent qu'à ce moment.
2. Écarte les défis incompatibles avec le concept retenu dans `SUJET.md`.
3. À difficulté égale, préfère le défi qui compte le moins d'équipes inscrites. Le nombre est
   affiché en direct sur <https://www.nuitdelinfo.com/defis>.
4. Regroupe : plusieurs défis reposent sur le même travail (voir « Travail partagé »).
5. Note la nature de chaque défi retenu, d'après la colonne « Touche » : module autonome
   (interface, serveur), changement transversal (cœur, architecture, infrastructure, tout le
   site) ou livrable externe (hors site, paquet séparé). Pas plus d'un changement transversal en
   cours à la fois.

## Grille des 28 défis

**Grille périmée** : la liste officielle compte 34 défis depuis le lancement (7 nouveaux, le
Secrétaire Blindé retiré). Les éléments attendus font foi sur la page de chaque défi.

Résumés rédigés le 2 décembre à partir des énoncés. La colonne « Effort » est une estimation, à
revoir quand les éléments attendus seront publiés.

| Défi | Ce qu'il faut livrer | Touche | Effort |
|---|---|---|---|
| [All in sur l'expérience utilisateur](https://www.nuitdelinfo.com/defis/01a231bc-3fea-7c6d-a36e-69908c2c7d69) | Une fonctionnalité inspirée du casino, intégrée au projet | Interface | Faible |
| [Casse-site](https://www.nuitdelinfo.com/defis/01a21886-6d95-7ee9-972f-0a2a1b2b027d) | Un casse-briques revisité ; présentation de 5 minutes devant des examinateurs | Interface | Moyen |
| [Conforme by design](https://www.nuitdelinfo.com/defis/01a2313a-b91a-7577-8e83-b811bdd552c9) | Mentions légales et politique de confidentialité exactes, partage vers deux réseaux sociaux, mesure d'audience réelle, le tout sans pistage | Interface, serveur, rédaction | Moyen |
| [Copilote Responsable](https://www.nuitdelinfo.com/defis/01a22be8-cb06-7c0e-a2a6-21f08d9522e8) | Un assistant IA ciblé, transparent sur ses limites, et un site qui marche encore sans l'IA | Serveur, IA | Élevé |
| [Ctrl+Alt+Lab](https://www.nuitdelinfo.com/defis/01a21de8-b424-7777-ba0f-f255a4769b1a) | Un objet connecté imaginaire, montré comme un jumeau numérique avec des mesures simulées | Interface | Faible |
| [curl-moi ça](https://www.nuitdelinfo.com/defis/01a22bfb-7700-71ba-8812-1cc70aa7f82b) | À la même adresse, `curl` reçoit le site en texte sur 80 colonnes | Serveur | Moyen |
| [Data Detective](https://www.nuitdelinfo.com/defis/01a22d88-5efb-7525-a26f-c1dae37cd544) | Un contrôle qui explique d'où vient un résultat affiché et ce qui change si une donnée manque ou est en double | Cœur, interface | Moyen |
| [Débranchez le serveur !](https://www.nuitdelinfo.com/defis/01a1ef0c-f62a-700e-ba82-d70f0da6c70f) | Des échanges entre utilisateurs en pair-à-pair, avec un serveur réduit au minimum | Architecture | Élevé |
| [Mission sous la Manche](https://www.nuitdelinfo.com/defis/01a212bd-b506-78ad-bfbb-aefd13f4b66c) | Un mode hors ligne avec des événements (tremblement, mode sombre, anglais puis français) et une activité pour les familles | Interface | Moyen |
| [Des designs pro, sans designer](https://www.nuitdelinfo.com/defis/01a22395-4cdf-7e92-8997-0c6b835d3b4b) | Le pack de designs Brandak intégré intelligemment dans le site | Interface | Faible |
| [DocAgent](https://www.nuitdelinfo.com/defis/01a1d982-924b-7b7d-b297-cd380d92dcf2) | Un assistant IA qui analyse, corrige, vérifie, structure et résume les contenus du site | Serveur, IA | Élevé |
| [Faire revenir une mascotte d'antan](https://www.nuitdelinfo.com/defis/01a21535-bf5f-7f01-a633-6e0c4f96e38a) | Une mascotte originale qui aide selon le contexte et qu'on peut faire taire | Interface | Moyen |
| [GreenSkill](https://www.nuitdelinfo.com/defis/01a21f23-42c9-7c60-89c8-11ec0c8b6ee4) | Des skills d'IA qui détectent et corrigent le code gourmand, appliqués au code du projet | Hors site | Faible |
| [IA qu'à demander](https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b) | Un serveur MCP qui expose les fonctions du site à un assistant IA | Serveur | Moyen |
| [Info ou intox ?](https://www.nuitdelinfo.com/defis/01a230de-933d-71e7-9752-880145f10fa9) | Un module qui estime la fiabilité d'un texte collé et explique sa méthode | Serveur, IA | Moyen |
| [Jour 1 → Dernier jour](https://www.nuitdelinfo.com/defis/01a22cb7-8fff-70d1-80b1-32f1b9d8f2d3) | Le cycle de vie complet d'un compte, de la demande à la fermeture, avec plusieurs acteurs | Serveur, interface, stockage | Élevé |
| [Le dRAMe de la pénurie](https://www.nuitdelinfo.com/defis/01a231a1-88f9-75fd-a1bd-2106e1d5ae9e) | L'image Docker du projet la plus petite possible, testée sans Internet | Infrastructure | Moyen |
| [Le pingouin prend la page !](https://www.nuitdelinfo.com/defis/01a23610-d89d-7a23-9c3b-57ec4a00a326) | Un mini-jeu où les éléments HTML de la page servent de décor | Interface | Moyen |
| [Le Secrétaire Blindé](https://www.nuitdelinfo.com/defis/01a233f2-fcdc-79be-89b1-58c1f97414f2) | Une IA qui trie les messages des utilisateurs, résiste aux manipulations et n'agit jamais sans accord humain | Serveur, IA | Élevé |
| [Litha Coffee Loading](https://www.nuitdelinfo.com/defis/01a22be3-cb75-733d-846a-5edcdaae6cfa) | Un indicateur de chargement « machine à café », publié en paquet npm réutilisable | Paquet séparé | Moyen |
| [Making-of automatisé](https://www.nuitdelinfo.com/defis/01a22cf3-28f4-7ba7-8918-fb53296c0392) | Un récit de la nuit publié au fil de l'eau, automatisé autant que possible | Hors site | Moyen |
| [Pitch](https://www.nuitdelinfo.com/defis/01a1d3ab-7a4d-760c-ae25-92661699c46d) | Le sujet national présenté en 180 secondes | Hors site | Faible |
| [Prends tes ailes !](https://www.nuitdelinfo.com/defis/01a22c65-1a7a-7ec5-af15-6634b2c866b0) | Un site qui tient dans 300 Mo de mémoire, avec les techniques employées | Tout le site | Faible |
| [Programmez en langage D](https://www.nuitdelinfo.com/defis/01a22e72-b893-7b5b-9fe3-84a2759bd0c8) | Tout le projet écrit en D | Toute la stack | Incompatible |
| [Re-bienvenue au PHP](https://www.nuitdelinfo.com/defis/01a1d3ab-7a57-7cae-89f3-378b38dde48e) | Tout le projet écrit en PHP | Toute la stack | Incompatible |
| [TELEVORA – 30 secondes pour convaincre](https://www.nuitdelinfo.com/defis/01a22291-f882-7510-9a40-87f00776c04f) | Une vidéo de 30 secondes en animation 3D qui présente le projet | Hors site | Élevé |
| [Un café, deux sucres, trois erreurs dans les logs](https://www.nuitdelinfo.com/defis/01a20815-a15b-7ef3-a499-50a07046966a) | Un système qui enregistre les erreurs, permet de les retrouver et aide à en trouver la cause | Serveur, interface | Moyen |
| [La Description Produit Caméléon](https://www.nuitdelinfo.com/defis/01a1d3ab-7a58-7620-8e3b-b460b643ae18) | Une page produit dont l'interface change selon l'article ; données JSON fournies | Interface | Moyen |

## Travail partagé

- **Même contenu, autre client** : curl-moi ça, IA qu'à demander, Data Detective. Tous lisent
  `src/core` ; le deuxième coûte beaucoup moins que le premier.
- **Un appel à un modèle d'IA côté serveur** : Copilote Responsable, Secrétaire Blindé, DocAgent,
  Info ou intox. La clé d'API et le repli en cas de panne se construisent une seule fois.
- **Sobriété** : Prends tes ailes, le dRAMe, Conforme by design. Ils récompensent des choix déjà
  inscrits dans la constitution (pas de ressource tierce, peu de dépendances).
- **Jeu dans la page** : Casse-site, Le pingouin prend la page, All in.
