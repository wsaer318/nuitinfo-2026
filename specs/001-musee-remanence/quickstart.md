# Vérifier le musée

Prérequis : `npm install`. Les routes et les adresses sont dans [contracts/api.md](contracts/api.md),
la règle de netteté dans [data-model.md](data-model.md).

## Automatique

```bash
npm run check
```

Doit passer : lint, types, tests du cœur et des routes, build, démarrage réel.

## Dans le navigateur, comme en ligne

```bash
npm run prod
```

Puis, sur <http://localhost:3000> :

| # | Geste | Attendu | Couvre |
|---|---|---|---|
| 1 | Ouvrir `/` | Nom, phrase d'accueil, six salles avec leurs états, un souvenir désigné | P1.1, P2.8 |
| 2 | Au clavier seul : seuil → salle → souvenir | Fiche atteinte en trois activations, ordre du focus logique | SC-001, SC-003 |
| 3 | Ouvrir une fiche d'avant 2027 | Cartel, relevé, « archive », lien vers la source | P1.3 |
| 4 | Ouvrir une fiche d'après 2026 | « rapporté », trait cyan | P1.4 |
| 5 | Ouvrir une fiche sans rien activer, recharger | État inchangé | P2.7 |
| 6 | Activer « Raviver » | Trait redessiné, « Ce souvenir est de nouveau net pour tous » | P2.2 |
| 7 | Dans une fenêtre privée, ouvrir la même fiche | Souvenir net | P2.3, SC-004 |
| 8 | Activer « Raviver » une seconde fois | « déjà net », compteur inchangé | P2.6 |
| 9 | Arrêter le serveur, le relancer | Mêmes compteurs, mêmes heures | SC-007 |
| 10 | Couper l'API (lancer seulement l'interface) | Salles et fiches lisibles, état annoncé indisponible | cas limite |
| 11 | Ouvrir `/visite` | Traits lumineux, déplacement, pose longue qui prolonge le trait | P3.1, P3.2 |
| 12 | Relâcher la pose longue à mi-course | Le trait revient, rien n'est compté | P3.2 |
| 13 | Changer de niveau, recharger | Niveau conservé, plus modifié automatiquement | P3.5 |
| 14 | Activer « moins d'animations » dans le système, ouvrir `/visite` | Galerie de cartels, avec un lien pour entrer en 3D | P3.4 |
| 15 | Zoom du texte à 200 %, écran de 360 px | Rien de coupé | cas limite |

## Simuler trois jours sans visite

Lancer le serveur avec une date d'ouverture reculée et un journal vide :

```bash
DOSSIER_DONNEES=donnees-essai OUVERT_LE=2026-11-30T00:00:00Z npm start
```

Attendu : toutes les salles « presque effacé », le seuil désigne un souvenir rapporté avec son
début de trait et l'action « Raviver ce souvenir pour tout le monde » (SC-009).

## Mesures

| Mesure | Comment | Seuil |
|---|---|---|
| Seuil en 4G lente | Outils du navigateur, cache vide, profil « 4G lente » | titre, salles et première action en moins de 3 s |
| Lot initial | Sortie de `npm run build` | three.js absent du lot du seuil |
| Fluidité | Compteur affiché par `/visite?mesure=1`, trente secondes dans une salle | 30 images par seconde, ou descente d'un niveau en moins de 5 s |

Les mesures de la première salle 3D sont notées (appareil, niveau, octets, images par seconde) :
elles servent de référence au défi GreenSkill.
