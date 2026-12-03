# Décisions techniques

Aucune inconnue ne restait dans le contexte technique. Ce fichier garde les choix qui auraient pu
être faits autrement.

## Dessiner un trait en 3D

- **Décision** : une courbe lissée passant par les points du cœur (`CatmullRomCurve3`), habillée
  en tube (`TubeGeometry`). La netteté règle la part du tube dessinée (`setDrawRange`) : le trait
  se défait par la fin et se redessine sans reconstruire la géométrie.
- **Raison** : un tube a une épaisseur réelle sur tous les appareils, reçoit le halo, et la part
  dessinée est un simple nombre à animer pendant la pose longue.
- **Écarté** : les lignes natives de WebGL (un pixel d'épaisseur sur la plupart des appareils) ;
  les lignes épaisses de `three/addons/lines` (plus de code pour le même effet).

## Halo, reflets, profondeur

- **Décision** : halo par `UnrealBloomPass` au niveau « grand spectacle » seulement. Reflet au
  sol par une copie retournée des tubes sous un sol semi-transparent, aux deux premiers niveaux.
  Profondeur de champ et poussière en dernier, premières coupées.
- **Raison** : la copie retournée coûte un second affichage de quelques tubes, loin du prix d'un
  vrai miroir ; elle tient sur un téléphone.
- **Écarté** : `Reflector` (un rendu complet de la scène en plus à chaque image).

## three.js sans surcouche React

- **Décision** : three.js seul, piloté depuis un effet React qui monte et démonte la scène.
- **Raison** : une dépendance de moins à comprendre ; la scène est un module ordinaire, importé
  dynamiquement, donc absent du lot initial.
- **Écarté** : react-three-fiber et drei (deux dépendances, un modèle mental de plus).

## Où vit la mémoire commune

- **Décision** : en mémoire dans le processus, reconstruite au démarrage à partir d'un journal en
  ajout seul (`visites.jsonl`, une visite par ligne). Le journal est une interface à deux
  méthodes (`lire`, `ajouter`) ; les tests en utilisent une version en mémoire.
- **Raison** : le journal est à la fois la persistance et le registre demandé par FR-018 et
  FR-033. Une ligne ajoutée ne peut pas corrompre les précédentes.
- **Écarté** : SQLite (une dépendance native à faire tenir dans l'image) ; un fichier JSON
  réécrit à chaque visite (perte possible en cas d'arrêt pendant l'écriture).
- **À vérifier sur l'hébergement** : le dossier `DOSSIER_DONNEES` doit être sur un volume qui
  survit à un redéploiement (SC-007).

## Qui est « le même visiteur »

- **Décision** : l'interface crée un identifiant aléatoire gardé pour la durée de l'onglet
  (`sessionStorage`) et l'envoie dans l'en-tête `X-Session`. Un client qui n'en envoie pas est
  reconnu par une empreinte de son adresse et de son agent, calculée en mémoire. Ni l'un ni
  l'autre n'est écrit dans le journal.
- **Raison** : FR-017 demande de reconnaître une répétition, FR-018 et FR-040 interdisent de
  garder de quoi identifier quelqu'un.
- **Limite de rythme** : trente ravivages acceptés par minute pour tout le musée ; au-delà, le
  serveur répond 429. Un automate qui change de session à chaque appel est ainsi borné.

## Comment l'interface connaît la netteté

- **Décision** : le catalogue est importé du cœur dans le lot de l'interface. L'API ne renvoie
  que la mémoire (heure du dernier ravivage, nombre de ravivages par souvenir) et l'heure du
  serveur. L'interface calcule la netteté avec la même fonction du cœur.
- **Raison** : les pages restent complètes si l'API ne répond pas ; la règle n'existe qu'à un
  endroit.

## Donner le musée aux défis

- **Décision** : `DefiServeur` devient `(app, nom, musee) => void`. L'objet `musee` vient de
  `creerMusee` dans le cœur ; les routes du sujet utilisent le même.
- **Raison** : un défi serveur doit lire l'état et raviver avec le même comptage (FR-019) sans
  importer `src/server` ni repasser par HTTP.
- **Écarté** : un objet global dans le cœur (impossible à remplacer dans un test).

## Écrire trente traits en une nuit

- **Décision** : cinq générateurs paramétrés (onde, hélice, spirale, orbite, contour par points)
  dans `traits.ts`. Chaque souvenir appelle un générateur avec ses paramètres et dit en une
  phrase ce que le trait évoque. Tous les traits sont ramenés à 128 points dans un cube de côté 2.
- **Raison** : un trait par souvenir reste propre à lui (FR-003) sans dessiner à la main, et le
  même tableau sert à la 3D, au SVG et au texte.
- **Pièce témoin** : l'onde gravitationnelle. Son trait est une onde dont la fréquence monte de
  35 à 150 Hz, comme le signal mesuré le 14 septembre 2015.
