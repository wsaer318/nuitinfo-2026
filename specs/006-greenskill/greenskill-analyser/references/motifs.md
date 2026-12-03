# Catalogue des motifs gourmands

## 1. Objets créés à chaque image

**Ce que ça coûte** : allocations mémoire répétées et pression sur le ramasse-miettes.
**Comment le repérer** : `rg -n "new (Vector[234]|Color|Matrix4|Quaternion)\(" src/`.
**Quand ce n'est pas un problème** : les créations sont rares, hors de la boucle d'animation, ou l'objet doit réellement être nouveau.
**Correction** : déclarer les objets temporaires hors de la boucle ou les réutiliser en les réinitialisant.

**Avant**
```ts
function mettreAJour(delta: number) {
  const vitesse = new Vector3(1, 0, 0);
  vitesse.multiplyScalar(delta);
  objet.position.add(vitesse);
}
```

**Après**
```ts
const vitesse = new Vector3();

function mettreAJour(delta: number) {
  vitesse.set(1, 0, 0).multiplyScalar(delta);
  objet.position.add(vitesse);
}
```

**Comment mesurer le gain** : comparer les allocations au cours d'une séance chronométrée et surveiller l'activité du ramasse-miettes.

## 2. Ressources three.js jamais libérées

**Ce que ça coûte** : mémoire GPU et mémoire JavaScript qui restent retenues après démontage ou changement de scène.
**Comment le repérer** : `rg -n "(Geometry|Material|Texture|RenderTarget)|dispose\(" src/web/visite3d/`.
**Quand ce n'est pas un problème** : la ressource est partagée et restera utilisée jusqu'au démontage global.
**Correction** : parcourir les ressources propres au niveau au démontage et appeler `dispose()` sur les géométries, matériaux, textures et cibles.

**Avant**
```ts
const geometrie = new THREE.BoxGeometry(1, 1, 1);
const materiau = new THREE.MeshBasicMaterial({ color: 0xffffff });
const maillage = new THREE.Mesh(geometrie, materiau);
scene.add(maillage);
```

**Après**
```ts
const geometrie = new THREE.BoxGeometry(1, 1, 1);
const materiau = new THREE.MeshBasicMaterial({ color: 0xffffff });
const maillage = new THREE.Mesh(geometrie, materiau);
scene.add(maillage);

return () => {
  scene.remove(maillage);
  materiau.dispose();
  geometrie.dispose();
};
```

**Comment mesurer le gain** : comparer les compteurs de textures, géométries et programmes avant et après plusieurs montages/démontages.

## 3. Boucle de rendu inutile

**Ce que ça coûte** : processeur et batterie quand l'onglet est caché ou que l'état ne change pas.
**Comment le repérer** : `rg -n "requestAnimationFrame\(" src/`.
**Quand ce n'est pas un problème** : la scène change à chaque image ou un effet temporel est visible.
**Correction** : mettre en pause la boucle pour un onglet caché ou quand aucun mouvement n'est nécessaire ; reprendre à la reprise de visibilité.

**Avant**
```ts
function dessiner() {
  renderer.render(scene, camera);
  requestAnimationFrame(dessiner);
}
```

**Après**
```ts
let actif = true;

function dessiner() {
  if (!actif) return;
  renderer.render(scene, camera);
  requestAnimationFrame(dessiner);
}

document.addEventListener("visibilitychange", () => {
  actif = !document.hidden;
  if (actif) dessiner();
});
```

**Comment mesurer le gain** : compter les appels à `render()` ou mesurer le temps processeur avant et après cinq minutes en arrière-plan.

## 4. Définition de rendu sans plafond

**Ce que ça coûte** : nombre excessif de pixels calculés sur les écrans à haute densité.
**Comment le repérer** : `rg -n "setPixelRatio|devicePixelRatio|setSize\(" src/web/visite3d/`.
**Quand ce n'est pas un problème** : un rendu haute densité est nécessaire et le matériel tient confortablement la charge.
**Correction** : limiter le ratio de pixels à une valeur adaptée aux niveaux de rendu disponibles.

**Avant**
```ts
renderer.setPixelRatio(window.devicePixelRatio);
```

**Après**
```ts
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
```

**Comment mesurer le gain** : comparer le nombre de pixels rendus et la durée moyenne d'une image.

## 5. Appels réseau dans une boucle

**Ce que ça coûte** : bande passante, serveur sollicité en rafale et latence cumulée.
**Comment le repérer** : `rg -n "\bfetch\(" src/`.
**Quand ce n'est pas un problème** : les appels sont déclenchés par une action unique ou une pagination explicitement demandée.
**Correction** : regrouper les éléments dans un seul appel ou limiter les requêtes par une file avec délai.

**Avant**
```ts
for (const id of ids) {
  await fetch(`/api/souvenirs/${id}`);
}
```

**Après**
```ts
await fetch("/api/souvenirs", {
  method: "POST",
  headers: { "Content-Type": "application/json" },
  body: JSON.stringify({ ids }),
});
```

**Comment mesurer le gain** : compter les requêtes et comparer les octets transférés pour le même parcours.

## 6. Lecture de fichier à chaque requête

**Ce que ça coûte** : lectures disque, allers-retours système et temps de réponse répétés.
**Comment le repérer** : `rg -n "readFile(Sync)?\(" src/server/`.
**Quand ce n'est pas un problème** : le fichier change et doit être relu à chaque fois, ou le volume est lu une seule fois au démarrage.
**Correction** : charger les données immuables au démarrage ou conserver une copie validée en mémoire.

**Avant**
```ts
export function lireConfig() {
  return readFileSync("config.json", "utf8");
}
```

**Après**
```ts
const configuration = readFileSync("config.json", "utf8");

export function lireConfig() {
  return configuration;
}
```

**Comment mesurer le gain** : compter les lectures disque avec une série de requêtes identiques.

## 7. Constructions répétées de tableaux ou de chaînes

**Ce que ça coûte** : allocations et recopies répétées dans une boucle.
**Comment le repérer** : `rg -n "(\\[\\.\\.\\.|\\.concat\\()|\\+=|= .*\\+ .*" src/`.
**Quand ce n'est pas un problème** : les données sont très petites ou la construction a lieu hors des chemins fréquents.
**Correction** : pousser dans une liste existante ou utiliser un constructeur adapté une seule fois.

**Avant**
```ts
let resultat = "";
for (const mot of mots) resultat = resultat + mot + " ";
```

**Après**
```ts
const resultat = mots.join(" ");
```

**Comment mesurer le gain** : comparer le temps CPU et les allocations sur le même grand tableau.

## 8. Recherche répétée dans une liste

**Ce que ça coûte** : complexité linéaire répétée, notamment pour les listes longues.
**Comment le repérer** : `rg -n "(\\.find\\(|\\.filter\\(|\\.includes\\()" src/`.
**Quand ce n'est pas un problème** : la liste reste très petite ou la recherche n'a lieu qu'une fois.
**Correction** : construire une `Map` une fois et rechercher par clé.

**Avant**
```ts
for (const id of ids) {
  const souvenir = souvenirs.find((item) => item.id === id);
}
```

**Après**
```ts
const souvenirsParId = new Map(souvenirs.map((item) => [item.id, item]));
for (const id of ids) {
  const souvenir = souvenirsParId.get(id);
}
```

**Comment mesurer le gain** : chronométrer 10 000 recherches avec des collections croissantes.

## 9. Calcul lourd refait à chaque rendu React

**Ce que ça coûte** : processeur et affichages inutiles.
**Comment le repérer** : `rg -n "useMemo|useEffect|\\.sort\\(|\\.filter\\(|\\.map\\(" src/web/`.
**Quand ce n'est pas un problème** : le calcul est peu coûteux, les entrées changent toujours ou son résultat doit être recalculé.
**Correction** : mémoriser uniquement les calculs lourds avec leurs dépendances réelles.

**Avant**
```tsx
export function Liste({ elements }: { elements: Element[] }) {
  const ordonne = elements.filter((element) => element.visible).sort((a, b) => a.nom.localeCompare(b.nom));
  return <ul>{ordonne.map((element) => <li key={element.id}>{element.nom}</li>)}</ul>;
}
```

**Après**
```tsx
export function Liste({ elements }: { elements: Element[] }) {
  const ordonne = useMemo(
    () => elements.filter((element) => element.visible).sort((a, b) => a.nom.localeCompare(b.nom)),
    [elements],
  );
  return <ul>{ordonne.map((element) => <li key={element.id}>{element.nom}</li>)}</ul>;
}
```

**Comment mesurer le gain** : compter les exécutions du calcul et mesurer les rendus sur une mise à jour React.

## 10. Écouteurs, minuteries et observateurs jamais retirés

**Ce que ça coûte** : mémoire retenue, appels répétés et processeur inutile.
**Comment le repérer** : `rg -n "(addEventListener|removeEventListener|setInterval|clearInterval|setTimeout|clearTimeout|IntersectionObserver|ResizeObserver)" src/`.
**Quand ce n'est pas un problème** : la ressource vit pendant toute la durée de l'application et n'est pas démontée séparément.
**Correction** : retirer l'écouteur ou nettoyer la minuterie dans la fonction de démontage.

**Avant**
```ts
window.addEventListener("resize", redimensionner);
const minuteur = setInterval(actualiser, 1000);
```

**Après**
```ts
window.addEventListener("resize", redimensionner);
const minuteur = setInterval(actualiser, 1000);

function nettoyer() {
  window.removeEventListener("resize", redimensionner);
  clearInterval(minuteur);
}
```

**Comment mesurer le gain** : compter les abonnements actifs avant et après plusieurs montages/démontages.

## 11. Import d'une bibliothèque entière

**Ce que ça coûte** : réseau, temps de parsing et taille du lot initial.
**Comment le repérer** : `rg -n "import \\* as " src/`.
**Quand ce n'est pas un problème** : le paquet est déjà partagé ou son mécanisme de lot vérifie les exports réellement utilisés.
**Correction** : importer les fonctions ou modules nécessaires à la place du namespace complet.

**Avant**
```ts
import * as trois from "three";
```

**Après**
```ts
import { Vector3, Scene, WebGLRenderer } from "three";
```

**Comment mesurer le gain** : comparer la taille brute et gzip du lot avant/après l'import ciblé.
