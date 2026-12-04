# Catalogue des motifs gourmands

## 1. Objets créés à chaque image

**Ce que ça coûte** : allocations mémoire répétées et pression sur le ramasse-miettes.
**Comment le repérer** : `rg -n "new (Vector[234]|Color|Matrix4|Quaternion)\(" src/`.
**Quand ce n'est pas un problème** : les créations sont rares, hors de la boucle d'animation, ou l'objet doit réellement être nouveau.
**Correction** : déclarer les objets temporaires hors de la boucle ou les réutiliser en les réinitialisant.

**Avant**
```ts
import { Vector3 } from "three";

function mettreAJour(objet: { position: Vector3 }, delta: number): void {
  const vitesse = new Vector3(1, 0, 0);
  vitesse.multiplyScalar(delta);
  objet.position.add(vitesse);
}
```

**Après**
```ts
import { Vector3 } from "three";
const vitesse = new Vector3();

function mettreAJour(objet: { position: Vector3 }, delta: number): void {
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
import * as THREE from "three";

function creerMaillage(scene: THREE.Scene) {
  const geometrie = new THREE.BoxGeometry(1, 1, 1);
  const materiau = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const maillage = new THREE.Mesh(geometrie, materiau);
  scene.add(maillage);
  return { maillage, detruire() {} };
}
```

**Après**, remplacer le retour de `creerMaillage`.
```ts
return {
  maillage,
  detruire() {
    scene.remove(maillage);
    materiau.dispose();
    geometrie.dispose();
  },
};
```

**Comment mesurer le gain** : comparer les compteurs de textures, géométries et programmes avant et après plusieurs montages/démontages.

## 3. Rendu continu alors que la scène est immobile

**Ce que ça coûte** : processeur et batterie quand la scène est visible mais immobile.
**Comment le repérer** : `rg -n "requestAnimationFrame\(" src/`.
**Quand ce n'est pas un problème** : la scène change à chaque image, par exemple pendant une animation ou avec des contrôles amortis.
**Correction** : pour une scène statique, dessiner une image au démarrage puis à chaque changement. Ne relancer le rendu que si une interaction a invalidé l'image. Les navigateurs suspendent déjà généralement `requestAnimationFrame` dans les onglets cachés.

**Avant**
```ts
function installer(dessiner: () => void): () => void {
  let image: number;
  function boucle(): void {
    dessiner();
    image = requestAnimationFrame(boucle);
  }
  image = requestAnimationFrame(boucle);
  return () => cancelAnimationFrame(image);
}
```

**Après**
```ts
function installer(dessiner: () => void, controles: {
  addEventListener(type: "change", listener: () => void): void;
  removeEventListener(type: "change", listener: () => void): void;
}): () => void {
  controles.addEventListener("change", dessiner);
  dessiner();
  return () => {
    controles.removeEventListener("change", dessiner);
  };
}
```

**Comment mesurer le gain** : compter les appels à `render()` ou comparer le temps processeur pendant cinq minutes, onglet visible et scène immobile, avant et après.

## 4. Définition de rendu sans plafond

**Ce que ça coûte** : nombre excessif de pixels calculés sur les écrans à haute densité.
**Comment le repérer** : `rg -n "setPixelRatio|devicePixelRatio|setSize\(" src/web/visite3d/`.
**Quand ce n'est pas un problème** : un rendu haute densité est nécessaire et le matériel tient confortablement la charge.
**Correction** : limiter le ratio de pixels à une valeur adaptée aux niveaux de rendu disponibles.

**Avant**
```ts
import { Scene, WebGLRenderer } from "three";

function creerRendu(scene: Scene, largeur: number, hauteur: number) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio || 1);
  renderer.setSize(largeur, hauteur);
  scene.background = null;
  return renderer;
}
```

**Après**
```ts
import { Scene, WebGLRenderer } from "three";

function creerRendu(scene: Scene, largeur: number, hauteur: number) {
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setSize(largeur, hauteur);
  scene.background = null;
  return renderer;
}
```

**Comment mesurer le gain** : comparer le nombre de pixels rendus et la durée moyenne d'une image.

## 5. Appels réseau dans une boucle

**Ce que ça coûte** : bande passante, serveur sollicité en rafale et latence cumulée.
**Comment le repérer** : `rg -n "\bfetch\(" src/`.
**Quand ce n'est pas un problème** : les appels sont déclenchés par une action unique ou une pagination explicitement demandée.
**Correction** : utiliser une route de lot si le serveur en expose une. L'exemple déduplique uniquement des GET dont la réponse est stable pendant l'opération et pour lesquels un seul résultat réussi par identifiant suffit. Garder les appels distincts si chaque lecture doit observer un état frais ou si l'échec de chaque tentative compte. La copie locale contient uniquement des réponses réussies. Un statut HTTP d'erreur reste dans les résultats et le prochain doublon retente le GET. Un rejet de `fetch` remonte à l'appelant sans être mémorisé.

**Avant**
```ts
async function lire(ids: string[]): Promise<Response[]> {
  const reponses: Response[] = [];
  for (const id of ids) {
    const reponse = await fetch(`/api/souvenirs/${encodeURIComponent(id)}`);
    reponses.push(reponse);
  }
  return reponses;
}
```

**Après**
```ts
async function lire(ids: string[]): Promise<Response[]> {
  const parId = new Map<string, Response>();
  const reponses: Response[] = [];
  for (const id of ids) {
    const reponse = parId.get(id)?.clone() ?? (await fetch(`/api/souvenirs/${encodeURIComponent(id)}`));
    if (reponse.ok && !parId.has(id)) parId.set(id, reponse);
    reponses.push(reponse);
  }
  return reponses;
}
```

**Comment mesurer le gain** : comparer le nombre de GET et les octets transférés lorsque la liste contient des identifiants répétés; les réponses doivent rester dans le même ordre.

## 6. Lecture de fichier à chaque requête

**Ce que ça coûte** : lectures disque, allers-retours système et temps de réponse répétés.
**Comment le repérer** : `rg -n "readFile(Sync)?\(" src/server/`.
**Quand ce n'est pas un problème** : le fichier change et doit être relu à chaque fois, ou le volume est lu une seule fois au démarrage.
**Correction** : charger les données immuables au démarrage ou conserver une copie validée en mémoire.

**Avant**
```ts
import { readFileSync } from "node:fs";

export function lireConfig() {
  return readFileSync("config.json", "utf8");
}
```

**Après**
```ts
import { readFileSync } from "node:fs";

const configuration = readFileSync("config.json", "utf8");

export function lireConfig() {
  return configuration;
}
```

**Comment mesurer le gain** : compter les lectures disque avec une série de requêtes identiques.

## 7. Constructions répétées de tableaux ou de chaînes

**Ce que ça coûte** : allocations et recopies répétées dans une boucle.
**Comment le repérer** : `rg -n '\[\s*\.\.\.|\.concat\(|[[:alnum:]_$]+\s*\+=' src/`.
**Quand ce n'est pas un problème** : les données sont très petites ou la construction a lieu hors des chemins fréquents.
**Correction** : pousser dans une liste existante ou utiliser un constructeur adapté une seule fois.

**Avant**
```ts
function construire(mots: string[]): string {
  let resultat = "";
  for (const mot of mots) {
    resultat += mot;
    resultat += " ";
  }
  return resultat;
}
```

**Après**
```ts
function construire(mots: string[]): string {
  // Garder aussi l'espace qui suit le dernier mot.
  const morceaux = Array.from(mots, (mot) => `${mot} `);
  return morceaux.join("");
}
```

**Comment mesurer le gain** : comparer le temps CPU et les allocations sur le même grand tableau.

## 8. Recherche répétée dans une liste

**Ce que ça coûte** : complexité linéaire répétée, notamment pour les listes longues.
**Comment le repérer** : `rg -n '\.find\(' src/`, puis vérifier si l'appel est imbriqué dans une boucle qui parcourt la même collection.
**Quand ce n'est pas un problème** : la liste reste très petite ou la recherche n'a lieu qu'une fois.
**Correction** : construire une `Map` une fois et rechercher par clé. Garder la première occurrence de chaque identifiant, comme `find`.

**Avant**
```ts
type Souvenir = { id: string };

function chercher(ids: string[], souvenirs: Souvenir[]): (Souvenir | undefined)[] {
  const resultats: (Souvenir | undefined)[] = [];
  for (const id of ids) {
    resultats.push(souvenirs.find((item) => item.id === id));
  }
  return resultats;
}
```

**Après**
```ts
type Souvenir = { id: string };

function chercher(ids: string[], souvenirs: Souvenir[]): (Souvenir | undefined)[] {
  const souvenirsParId = new Map<string, Souvenir>();
  for (const item of souvenirs) {
    if (!souvenirsParId.has(item.id)) souvenirsParId.set(item.id, item);
  }
  return ids.map((id) => souvenirsParId.get(id));
}
```

**Comment mesurer le gain** : chronométrer 10 000 recherches avec des collections croissantes.

## 9. Calcul lourd refait à chaque rendu React

**Ce que ça coûte** : processeur et affichages inutiles.
**Comment le repérer** : `rg -n 'useMemo|\.sort\(|\.filter\(' src/web/`, puis mesurer les calculs lourds lors de rendus répétés.
**Quand ce n'est pas un problème** : le calcul est peu coûteux, les entrées changent toujours ou son résultat doit être recalculé.
**Correction** : mémoriser uniquement les calculs lourds avec leurs dépendances réelles.

**Avant**
```tsx
type Entree = { id: string; nom: string; visible: boolean };

export function Liste({ elements }: { elements: Entree[] }) {
  const ordonne = elements
    .filter((element) => element.visible)
    .sort((a, b) => a.nom.localeCompare(b.nom));
  return <ul>{ordonne.map((element) => <li key={element.id}>{element.nom}</li>)}</ul>;
}
```

**Après**, importer `useMemo` depuis `react` et garder le type `Entree`.
```tsx
export function Liste({ elements }: { elements: Entree[] }) {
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
function installer(redimensionner: () => void, actualiser: () => void): void {
  // Chaque montage ajoute un écouteur et démarre une minuterie.
  window.addEventListener("resize", redimensionner);
  window.setInterval(actualiser, 1000);
}
```

**Après**
```ts
function installer(redimensionner: () => void, actualiser: () => void): () => void {
  window.addEventListener("resize", redimensionner);
  const minuteur = window.setInterval(actualiser, 1000);
  return () => {
    window.removeEventListener("resize", redimensionner);
    window.clearInterval(minuteur);
  };
}
```

**Comment mesurer le gain** : compter les abonnements actifs avant et après plusieurs montages/démontages.

## 11. Import d'une bibliothèque entière

**Ce que ça coûte** : réseau, temps de parsing et taille du lot initial.
**Comment le repérer** : `rg -n 'import \* as ' src/`.
**Quand ce n'est pas un problème** : le paquet est déjà partagé ou son mécanisme de lot vérifie les exports réellement utilisés.
**Correction** : importer les fonctions ou modules nécessaires à la place du namespace complet.

**Avant**
```ts
import * as trois from "three";

function dessiner(largeur: number, hauteur: number): void {
  const scene = new trois.Scene();
  const camera = new trois.PerspectiveCamera(60, largeur / hauteur, 0.1, 100);
  const renderer = new trois.WebGLRenderer({ antialias: true });
  renderer.render(scene, camera);
}
```

**Après**
```ts
import { PerspectiveCamera, Scene, WebGLRenderer } from "three";

function dessiner(largeur: number, hauteur: number): void {
  const scene = new Scene();
  const camera = new PerspectiveCamera(60, largeur / hauteur, 0.1, 100);
  const renderer = new WebGLRenderer({ antialias: true });
  renderer.render(scene, camera);
}
```

**Comment mesurer le gain** : comparer la taille brute et gzip du lot avant/après l'import ciblé.
