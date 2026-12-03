# Rapport d'analyse GreenSkill

## Méthode et limites

J'ai vérifié les extraits ci-dessous dans `origin/dev` au commit `574b08e`. Le fichier
`mesures-avant.md` est le relevé statique du ticket #39, généré avant les changements récents
de `dev` : il compte alors 2 occurrences de lecture de fichier, 2 appels `fetch` dans
`memoire.tsx`, 19 constructions explicites de `Vector`/`Color` dans `scene.ts`, et 6 sites
`requestAnimationFrame` dans `src/`. Il donne aussi 1 215 251 octets (346 087 gzip) pour
les fichiers compilés de cette version. Ces compteurs ne sont pas un profil d'exécution ;
je les utilise comme repères, pas comme preuve d'un gain.

## Constats vérifiés

| N° | Fichier:ligne | Motif (numéro du catalogue) | Ce que ça coûte | Correction proposée | Risque de la correction | Retenu par le relecteur |
|---|---|---|---|---|---|---|
| 1 | `src/server/main.ts:33` | 6 — Lecture de fichier à chaque requête | Le relevé #39 compte 2 sites `readFile` côté serveur. Celui-ci relit `index.html` pour chaque route HTML, soit une lecture disque par demande de page. | Lire le fichier une fois au démarrage, uniquement dans le mode qui sert l'interface compilée. | Faible | |
| 2 | `src/web/visite3d/scene.ts:1793` | 7 — Constructions répétées de tableaux | À chaque image et pour chaque arche, `map` crée un tableau temporaire avant le calcul des distances. Le compteur #39 de 19 `Vector`/`Color` explicites ne compte pas ces tableaux. | Calculer le minimum dans une boucle sans construire de tableau. | Faible | |
| 3 | `src/web/visite3d/scene.ts:1325` | 8 — Recherche répétée dans une liste | Un geste du pointeur parcourt les points de chaque trace retenue par le filtre de distance. Le catalogue contient 38 souvenirs et chaque courbe est échantillonnée en 64 segments (65 points) : le plafond statique est de 2 470 vérifications de points par geste, avant les filtres qui en évitent une partie. | Envisager un index spatial pour ne tester que les traces proches du rayon ; conserver le contrôle précis des points candidats. | Élevé : l'index doit suivre les mouvements et préserver la sélection. | |
| 4 | `src/web/memoire.tsx:119` | 5 — Appels réseau dans une boucle | Le relevé #39 trouve 2 sites `fetch` dans ce module. Le GET de mémoire est relancé toutes les 30 secondes par onglet visible, en plus de la lecture au retour à l'onglet. C'est un coût réel, mais la fréquence peut être nécessaire à la fraîcheur de l'état. | Aucun changement proposé sans mesure de charge ; la vérification de visibilité est déjà présente. | — | |
| 5 | `src/server/journal.ts:61` | 6 — Extension : écriture synchrone, hors du motif de lecture | Chaque ajout accepté appelle `appendFileSync` sur le fil principal du serveur. La mesure #39 compte des lectures, pas la latence de ces écritures ; leur durée n'a pas été mesurée. | Si un profil confirme un blocage, envisager une file d'écritures asynchrones ordonnées et faire remonter les erreurs. | Élevé : le contrat du journal et ses appelants doivent préserver l'ordre et la durabilité. | |

## 1. Index HTML relu pour chaque route

**Extrait vérifié**

```ts
const musee = creerMusee(journalSurFichier(), { ouvertLe });
const app = await creerApp(undefined, musee);

if (!apiSeule) {
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', async (c) => c.html(await readFile(`${racineWeb}/index.html`, 'utf8')));
}
```

**Correction proposée**

```ts
if (!apiSeule) {
  const index = await readFile(`${racineWeb}/index.html`, 'utf8');
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', (c) => c.html(index));
}
```

La lecture reste dans le chemin de production : le mode `--dev` n'a pas besoin de
`dist/web/index.html`.

## 2. Tableau temporaire construit à chaque image

**Extrait vérifié**

```ts
const lumiere = Math.min(1, 0.35 + p * 0.65);
for (const { matiere, pleine } of galerie.matieres) matiere.opacity = pleine * lumiere;
for (const { matiere, pleine, piliers } of galerie.arches) {
  const d = Math.min(...piliers.map((p) => camera.position.distanceTo(p)));
  matiere.opacity = pleine * lumiere * limiter((d - 3) / 5, 0, 1);
}
```

Ce bloc se trouve dans `animer`, appelée par la boucle d'images. `map` et l'opérateur
d'étalement construisent un tableau à chaque passage pour obtenir un minimum.

**Correction proposée**

```ts
for (const { matiere, pleine, piliers } of galerie.arches) {
  let d = Number.POSITIVE_INFINITY;
  for (const pilier of piliers) {
    d = Math.min(d, camera.position.distanceTo(pilier));
  }
  matiere.opacity = pleine * lumiere * limiter((d - 3) / 5, 0, 1);
}
```

## 3. Sélection d'un trait au pointeur

**Extrait vérifié**

```ts
for (const p of trace.pointsMonde) {
  const dx = p.x - trace.place.x;
  const dz = p.z - trace.place.z;
  pointMonde.set(
    trace.place.x + dx * cosA + dz * sinA,
    p.y,
    trace.place.z - dx * sinA + dz * cosA,
  );
  const score = rayon.distanceSqToPoint(pointMonde) / tol2;
  if (score < meilleurScore) {
    meilleurScore = score;
    meilleur = trace.id;
  }
}
```

La fonction parcourt d'abord `traces.values()` (ligne 1315), puis ces points. Elle est
appelée lors des gestes de souris ; le filtre sur le centre réduit le nombre réel de points
examinés. Les 38 traces et 65 points par courbe donnent une borne supérieure, pas un temps
de latence mesuré.

**Correction proposée**

Construire une fois un index spatial des traces, puis ne lancer cette boucle précise que sur
les candidats proches du rayon. Mesurer le temps de sélection et vérifier les mêmes gestes
avant de retenir cette modification.

## 4. Actualisation périodique de la mémoire

**Extrait vérifié**

```tsx
useEffect(() => {
  const controleur = new AbortController();
  void lire(controleur.signal);
  const minuterie = window.setInterval(() => {
    if (document.visibilityState === 'visible') void lire();
  }, PERIODE);
  const auRetour = () => {
    if (document.visibilityState === 'visible') void lire();
  };
```

`PERIODE` vaut 30 000 ms. Le module contient aussi un POST de ravivage ; le compteur de
deux appels réseau du ticket #39 désigne des sites de code, pas deux appels par période.
L'onglet caché ne déclenche pas la minuterie. C'est un coût réseau vérifié, mais je n'ai pas
de preuve que réduire la fréquence serait préférable à la fraîcheur actuelle.

**Correction proposée**

Aucun changement pour ce relevé. Conserver la garde de visibilité et ne revoir l'intervalle
qu'avec une mesure de charge et une exigence de fraîcheur explicite.

## 5. Écriture synchrone du journal

**Extrait vérifié**

```ts
return {
  lire: () => ecritures.map((ecriture) => ({ ...ecriture })),
  ajouter(ecriture) {
    const ligne = `${separateurNecessaire ? '\n' : ''}${JSON.stringify(ecriture)}\n`;
    separateurNecessaire = true;
    appendFileSync(chemin, ligne, 'utf8');
    separateurNecessaire = false;
    ecritures.push({ ...ecriture });
  },
};
```

`ajouter` est appelé lorsqu'une visite ou une promesse est enregistrée. Contrairement aux
deux lectures comptées dans `mesures-avant.md`, cette écriture synchrone n'est pas mesurée
par le script actuel ; aucune durée n'est avancée ici.

**Correction proposée**

Si une mesure révèle un blocage, remplacer l'écriture synchrone par une file asynchrone
sérialisée, puis attendre son résultat dans les appelants. Ce changement est à risque élevé :
il touche le contrat du journal, l'ordre des événements et la propagation des erreurs. Le
présent ticket ne modifie pas le code.
