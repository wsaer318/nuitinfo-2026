# GreenSkill

GreenSkill fournit un skill d'analyse qui détecte les structures de code surconsommatrices.
Il mesure une cible avant et après correction, puis explique les gains réellement observés.
Le livrable est conçu pour TypeScript, React, three.js et Node.

## Installer

Copier le dossier `greenskill-analyser` dans `.claude/skills/` du projet.

Pour rendre le skill disponible dans tous les projets, copier le même dossier dans `~/.claude/skills/`.

## Lancer

Utiliser la commande :

```text
/greenskill-analyser src/web/visite3d
```

Ou demander dans une phrase :

```text
réduis la consommation de src/web/visite3d/scene.ts
```

## Ce qu'on obtient

Le skill produit un tableau avec le fichier et la ligne, le motif détecté, son coût, la correction proposée et le gain mesuré.
