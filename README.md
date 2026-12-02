# Nuit de l'Info 2026

Site web réalisé pendant la Nuit de l'Info 2026, en réponse au sujet national.

## Lancer le site

Il faut Node 24 ou plus récent.

```sh
npm install
npm run prod
```

Le site est servi sur <http://localhost:3000>.

## Développer

```sh
npm run dev
```

L'interface s'ouvre sur <http://localhost:5173>, avec rechargement à chaque modification.
Avant de proposer un changement, cette commande doit passer :

```sh
npm run check
```

## Organisation du code

| Dossier | Contenu |
|---|---|
| `src/core/` | Les données et les règles du sujet, sans interface ni HTTP |
| `src/server/` | Le serveur, qui expose l'API et sert l'interface |
| `src/web/` | L'interface |
| `src/defis/` | Un dossier par défi relevé |

Le sujet et les défis relevés sont décrits dans [docs/SUJET.md](docs/SUJET.md) et
[docs/DEFIS.md](docs/DEFIS.md). Les règles de contribution sont dans [AGENTS.md](AGENTS.md).

## Licence

[MIT](LICENSE).
