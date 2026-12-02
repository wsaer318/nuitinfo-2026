# Nuit de l'Info 2026

Site répondant au sujet national de la Nuit de l'Info 2026, du jeudi 3 décembre à 16h39 au
vendredi 4 décembre à 08h01.

## Démarrer

Il faut Node 24 ou plus récent.

```sh
npm install
npm run dev
```

L'interface s'ouvre sur <http://localhost:5173> et le serveur écoute sur le port 3000.

Pour travailler avec Spec Kit et les agents, une fois par copie du dépôt :

```sh
npm run outils
```

Cette commande recrée `bac_a_sable/` et réinstalle l'outillage Spec Kit, que git ne suit pas.

Le travail se fait sur une branche par spécification, fusionnée dans `dev` quand ceci passe :

```sh
npm run check
```

`main` est ce qui est en ligne. Pour y porter `dev`, après avoir vu le site tourner :

```sh
npm run promouvoir
```

## Organisation

- [docs/SUJET.md](docs/SUJET.md) : le sujet et le concept retenu.
- [docs/DEFIS.md](docs/DEFIS.md) : les défis retenus et la grille des 28 défis.
- [AGENTS.md](AGENTS.md) : commandes, arborescence et règles d'écriture.
- [.specify/memory/constitution.md](.specify/memory/constitution.md) : les principes du projet.
- `specs/` : une spécification pour le sujet, puis une par défi.

## Ajouter un défi

```sh
npm run defi -- nom-du-defi
```

Le dossier `src/defis/nom-du-defi/` est créé. Le site le prend en compte sans autre inscription :
`web.tsx` ajoute une page à `/defis/nom-du-defi`, `server.ts` ajoute des routes. Supprimer le
dossier retire le défi.

## Déroulé de la Nuit

| Heure | Étape |
|---|---|
| 16h39 | Lire le sujet, relever les éléments attendus et les lots des défis. Pas de code. |
| 17h30 | Fixer le concept dans `docs/SUJET.md` et spécifier le sujet. |
| avant 21h30 | Inscrire l'équipe à cinq défis au plus. |
| 05h00 | Plus de nouveau défi. |
| 06h30 | Corrections seulement. |
| 07h00 | Dernière promotion de `dev` vers `main`, puis déposer les rendus. |
| 08h01 | Fin : le site doit être en ligne. |

## Licence

[MIT](LICENSE).
