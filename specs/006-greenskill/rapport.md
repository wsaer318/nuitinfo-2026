# Rapport d'analyse GreenSkill

## Constats vérifiés

| N° | Fichier:ligne | Motif | Ce que ça coûte | Correction proposée | Risque | Retenu par le relecteur |
|---|---|---|---|---|---|---|
| 1 | src/server/main.ts:32 | 6 — Lecture de fichier | La page compilée peut être relue depuis le disque pour chaque route HTML non statique. | Charger une fois `index.html` au démarrage, puis servir cette chaîne en mémoire. | Faible | |
| 2 | src/web/memoire.tsx:119 | 5 — Appels réseau réguliers | Une lecture `/api/memoire` peut être programmée toutes les 15 secondes, y compris dans certains contextes cachés. | Garder une vérification de visibilité avant chaque lecture de minuterie. | Faible | |
| 3 | src/web/visite3d/scene.ts:1284 | 3 — Boucle de rendu | Plusieurs reprises de `requestAnimationFrame` peuvent consommer des images, même si la protection est déjà présente. | Conserver un seul propriétaire de la boucle et vérifier `raf` avant toute programmation. | Moyen | |
| 4 | src/web/visite3d/scene.ts:390 | 4 — Définition de rendu | Les écrans à forte densité pourraient demander beaucoup plus de pixels sans plafond. | Conserver le plafond actuel et ne pas dépasser `ratioMax` ni les limites `PIXELS_MAX`. | Faible | |
| 5 | src/web/visite3d/scene.ts:1415 | 1 — Objets créés | Plusieurs objets temporaires de calcul sont créés près de la boucle d'animation. | Vérifier qu'ils restent hors des appels à `image()` et les réutiliser sans recréation. | Faible | |

## 1. Index HTML relu pour chaque route

**Extrait vérifié**

```ts
if (!apiSeule) {
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', async (c) => c.html(await readFile(`${racineWeb}/index.html`, 'utf8')));
}
```

**Correction proposée**

```ts
const index = await readFile(`${racineWeb}/index.html`, 'utf8');

if (!apiSeule) {
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', (c) => c.html(index));
}
```

**Résultat attendu** : aucune lecture disque par visite de route HTML. La mise en production reste inchangée tant que `index.html` est déjà construit avant le démarrage.

## 2. Relevé réseau périodique

**Extrait vérifié**

```tsx
useEffect(() => {
  const controleur = new AbortController();
  void lire(controleur.signal);
  const minuterie = window.setInterval(() => {
    if (document.visibilityState === 'visible') void lire();
  }, PERIODE);
  document.addEventListener('visibilitychange', auRetour);
  return () => {
    controleur.abort();
    window.clearInterval(minuterie);
  };
}, [lire]);
```

**Correction proposée**

```tsx
const minuterie = window.setInterval(() => {
  if (!document.hidden && document.visibilityState === 'visible') {
    void lire();
  }
}, PERIODE);
```

**Résultat attendu** : moins d'appels réseau inutiles lorsqu'une page reste réellement cachée. La lecture initiale et le retour à la visibilité restent inchangés.

## 3. Propriété unique de la boucle d'animation

**Extrait vérifié**

```ts
function boucler(): void {
  if (doitTourner()) {
    if (!raf) raf = requestAnimationFrame(image);
  } else if (raf) {
    cancelAnimationFrame(raf);
    raf = 0;
  }
}

function image(maintenant: number): void {
  raf = requestAnimationFrame(image);
}
```

**Correction proposée**

```ts
function programmerImage(): void {
  if (raf !== null) return;
  raf = requestAnimationFrame(image);
}
```

**Résultat attendu** : conserver une seule programmation en cours et ne pas modifier les rendus visibles. Cette correction doit rester limitée à la scène 3D partagée.

## 4. Plafond de densité déjà adaptatif

**Extrait vérifié**

```ts
const ratioMax = Math.min(window.devicePixelRatio || 1, grand ? 1.25 : 1);

function ratioPermis(): number {
  const plafond = Math.sqrt(PIXELS_MAX[niveau] / Math.max(1, l * h));
  return Math.max(0.25, Math.min(definition, ratioMax, plafond));
}
```

**Correction proposée** : conserver ces deux plafonds et ne pas remplacer `ratioPermis()` par `window.devicePixelRatio` directement.

**Résultat attendu** : éviter une augmentation involontaire du nombre de pixels. Le code vérifié semble déjà appliquer cette protection.

## 5. Objets temporaires hors de l'image

**Extrait vérifié**

```ts
const tip = new Vector3();
const projete = new Vector3();
const couleurTrainee = new Color();
let bulleEcrite = '';

function placerBulle(): void {
  // Projection et rendu de la bulle.
}
```

**Correction proposée** : conserver ces objets hors de `image()` et réinitialiser leurs valeurs avec `set()` plutôt que les recréer.

**Résultat attendu** : moins d'allocations dans le chemin qui tourne autour de la scène. Aucun effet visuel n'est changé.
