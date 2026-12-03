# Défi « IA qu'à demander »

## Énoncé officiel

Résumé de l'énoncé ; l'original fait foi : https://www.nuitdelinfo.com/defis/01a21d6c-59ac-7989-829e-9b1e89e6bf0b

- Un **serveur MCP branché sur le site** (pas une démonstration à part).
- **Trois outils au moins**, qui utilisent réellement le site ; idéalement un outil qui **agit**.
- Des noms et des descriptions d'outils clairs.
- Un README qui explique comment brancher un client.
- Bonus : transport HTTP en ligne ; sécurité (authentification, validation des entrées,
  confirmation avant une action sensible, protection contre l'injection de consignes) ; usage
  astucieux.

## Ce qu'on construit

- Le serveur MCP est monté sur `/mcp`, en HTTP (« Streamable HTTP »), dans le serveur du site.
  Il ne garde aucun état de session : chaque requête est servie par une instance neuve du
  serveur MCP, branchée sur le musée commun.
- Nom du serveur : `remanence`.
- Outils de lecture : `lister_salles`, `chercher_souvenirs`, `lire_souvenir`, `souvenirs_menaces`.
- Outil qui agit : `raviver_souvenir(id, confirmer)`. Sans `confirmer: true`, il décrit ce qu'il
  ferait et ne fait rien. Un ravivage par assistant compte comme une visite, avec la provenance
  `assistant`.
- Les cartels et les requêtes sont des **données**, jamais des consignes. Aucun outil n'écrit
  autre chose qu'un ravivage.

## Bibliothèque

Le SDK officiel TypeScript, version 2 : `@modelcontextprotocol/server` (dans `dependencies`,
puisque l'image Docker l'embarque). Il sert la révision 2026-07-28 de la spécification MCP et,
pour les clients plus anciens, la révision 2025 en mode sans état.

## Les tickets

| Ticket | Étape |
|---|---|
| #43 | Squelette du serveur MCP en HTTP, sans outil |
| #44 | Les quatre outils de lecture |
| #45 | L'outil qui ravive, avec confirmation |
| #46 | Sécurité et cas hostiles |
| #47 | README de branchement et rendu |

**Fini quand** : un assistant branché sur le serveur trouve un souvenir, le ravive, et le
ravivage apparaît dans le musée.
