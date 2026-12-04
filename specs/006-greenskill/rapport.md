# Rapport d'analyse GreenSkill

## Méthode et limites

Les extraits et leurs numéros de ligne ont été vérifiés dans la copie de travail au commit
`17a2fa7` (fusion de `origin/dev` à `2b354c9`). Le relevé statique du ticket #39,
[`mesures-avant.md`](mesures-avant.md), indique 1 215 251 octets (346 087 gzip) pour les
fichiers compilés et compte des occurrences dans le code. Le commit compilé pour ce relevé
reste inconnu. Les coûts ci-dessous sont déduits du code et les gains restent à mesurer.

## Constats vérifiés

| N° | Fichier:ligne | Motif | Ce que ça coûte | Correction proposée | Risque de la correction | Retenu par le relecteur |
|---|---|---|---|---|---|---|
| 1 | `src/server/main.ts:33` | 6 — Lecture de fichier à chaque requête | Le repli HTML relit `index.html` à chaque requête qui l'atteint. | Charger une fois le HTML compilé en mode production. | Faible si le serveur redémarre avec chaque nouveau build. | oui |
| 2 | `src/web/visite3d/scene.ts:1793` | 7 — Constructions répétées de tableaux | À chaque image, `map` alloue un tableau de distances par arche. | Calculer le même minimum dans une boucle. | Faible | oui |
| 3 | `src/web/visite3d/scene.ts:1325` | 8 — Recherche répétée dans une liste | Jusqu'à 2 470 vérifications de points par appel à `viserAuPointeur`, avant les filtres. Un geste peut déclencher plusieurs appels via `pointermove`. | Indexer les points par blocs bornés et garder le calcul exact pour les blocs candidats. | Moyen. Vérifier les sélections au bord des blocs et les égalités de score. | non : gain non mesuré pour un risque moyen sur la sélection, à reprendre après la Nuit |
| 4 | `src/web/visite3d/scene.ts:1842` | Calcul invariant répété dans une boucle | En mode animé, le même coefficient exponentiel est recalculé pour chaque trait dans une image. | Calculer le coefficient une seule fois par image. | Faible | oui |
| 5 | `src/server/journal.ts:61` | 6 — Extension du motif aux écritures synchrones | Chaque ajout au journal sur fichier occupe le fil principal jusqu'au retour de `appendFileSync`. | Attendre l'écriture asynchrone dans une file qui ordonne les mutations du musée. | Élevé. L'ordre des événements, la publication après écriture et la remontée des erreurs sont à vérifier. | non : risque élevé sur l'ordre du journal commun |

## 1. Index HTML relu pour chaque route

**Avant** (`src/server/main.ts:28–34`)

```ts
const musee = creerMusee(journalSurFichier(), { ouvertLe });
const app = await creerApp(undefined, musee);

if (!apiSeule) {
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', async (c) => c.html(await readFile(`${racineWeb}/index.html`, 'utf8')));
}
```

**Après** (`src/server/main.ts:31–34`)

```ts
if (!apiSeule) {
  const index = await readFile(`${racineWeb}/index.html`, 'utf8');
  app.use('*', serveStatic({ root: racineWeb }));
  app.get('*', (c) => c.html(index));
}
```

Le repli reçoit le même HTML pour une version donnée. Cette correction suppose que les fichiers
compilés sont déployés avec un redémarrage du serveur. Le mode `--dev` garde Vite pour
l'interface (`src/server/main.ts:13–20`).

## 2. Tableau temporaire construit à chaque image

**Avant** (`src/web/visite3d/scene.ts:1790–1795`)

```ts
        const lumiere = Math.min(1, 0.35 + p * 0.65);
        for (const { matiere, pleine } of galerie.matieres) matiere.opacity = pleine * lumiere;
        for (const { matiere, pleine, piliers } of galerie.arches) {
          const d = Math.min(...piliers.map((p) => camera.position.distanceTo(p)));
          matiere.opacity = pleine * lumiere * limiter((d - 3) / 5, 0, 1);
        }
```

La boucle d'images appelle `animer` à `src/web/visite3d/scene.ts:1584`. La formule
d'opacité utilise le minimum des distances et reste identique.

**Après** (`src/web/visite3d/scene.ts:1792–1795`)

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

**Avant** (`src/web/visite3d/scene.ts:1325–1338`)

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

La scène reçoit les 38 souvenirs du catalogue (`src/core/catalogue/souvenirs.ts:10`,
`src/web/visite3d/VisiteSeuil.tsx:269`). Chaque courbe fournit 65 points pour 64 segments
(`src/web/visite3d/scene.ts:965–967`). Les **2 470 vérifications de points par appel**
à `viserAuPointeur` sont une borne supérieure avant les filtres de présence et de distance
(`src/web/visite3d/scene.ts:1315–1320`). Un geste peut produire plusieurs événements
`pointermove` avec un appel chacun (`src/web/visite3d/scene.ts:1417` et `src/web/visite3d/scene.ts:1459`).

**Après** (dans `src/web/visite3d/scene.ts`)

Ajouter `Sphere` à l'import de `three`. Remplacer le champ `pointsMonde` de `Trace`
par ce champ.

```ts
blocsVisee: { points: Vector3[]; borne: Sphere }[];
```

Juste après le calcul du tableau local `pointsMonde` (ligne 967), indexer ses points dans
l'ordre. Dans `traces.set`, remplacer le raccourci `pointsMonde,` par `blocsVisee,`.

```ts
const blocsVisee: Trace['blocsVisee'] = [];
for (let debut = 0; debut < pointsMonde.length; debut += 8) {
  const points = pointsMonde.slice(debut, debut + 8);
  blocsVisee.push({ points, borne: new Sphere().setFromPoints(points) });
}
```

Dans le même périmètre que `viserAuPointeur`, après la déclaration de `pointMonde`,
ajouter cette fonction.

```ts
function tournerPoint(p: Vector3, place: Place, cosA: number, sinA: number): void {
  const dx = p.x - place.x;
  const dz = p.z - place.z;
  pointMonde.set(place.x + dx * cosA + dz * sinA, p.y, place.z - dx * sinA + dz * cosA);
}
```

Remplacer la boucle intérieure citée ci-dessus.

```ts
for (const { points, borne } of trace.blocsVisee) {
  tournerPoint(borne.center, trace.place, cosA, sinA);
  const seuil = borne.radius + tolerance + 1e-6;
  if (rayon.distanceSqToPoint(pointMonde) > seuil ** 2) continue;
  for (const p of points) {
    tournerPoint(p, trace.place, cosA, sinA);
    const score = rayon.distanceSqToPoint(pointMonde) / tol2;
    if (score < meilleurScore) {
      meilleurScore = score;
      meilleur = trace.id;
    }
  }
}
```

La rotation de la sphère suit celle des points et conserve son rayon. Si son centre est à une
distance du rayon supérieure au rayon de la sphère plus la tolérance, chacun de ses points est
hors tolérance. La petite marge protège ce rejet des arrondis aux coordonnées de la scène.
Les filtres d'origine, le score, le seuil strict et l'ordre des points et des traces restent
identiques. Comparer les identifiants sélectionnés et le temps par appel sur les mêmes gestes,
notamment en bordure, quand deux traces se superposent et quand elles tournent.

## 4. Coefficient d'amortissement recalculé pour chaque trait

**Avant** (`src/web/visite3d/scene.ts:1832–1842`)

```ts
      // Les traits.
      for (const trace of traces.values()) {
        const allee = presenceAllee.get(trace.salle) ?? 0;
        let voulue = allee;
        if (vise) {
          voulue = trace.id === vise ? 1 : trace.salle === salleCourante ? 0.018 : allee * 0.5;
        }
        // Un souvenir qui frôle la caméra s'efface : il boucherait la vue, énorme et flou.
        const proche = limiter((camera.position.distanceTo(trace.centre) - 2.5) / 3, 0, 1);
        if (trace.id !== vise) voulue *= proche;
        trace.presence += (voulue - trace.presence) * (reduit ? 1 : amortir(3.5, dt));
```

`amortir` calcule `1 - Math.exp(-k * dt)` (`src/web/visite3d/scene.ts:221–223`).
Pour la présence, `k` vaut 3,5 et `dt` reste identique dans toute l'image
(`src/web/visite3d/scene.ts:1579–1584`).

**Après** (même extrait)

```ts
      // Les traits.
      const amortissementPresence = reduit ? 1 : amortir(3.5, dt);
      for (const trace of traces.values()) {
        const allee = presenceAllee.get(trace.salle) ?? 0;
        let voulue = allee;
        if (vise) {
          voulue = trace.id === vise ? 1 : trace.salle === salleCourante ? 0.018 : allee * 0.5;
        }
        // Un souvenir qui frôle la caméra s'efface : il boucherait la vue, énorme et flou.
        const proche = limiter((camera.position.distanceTo(trace.centre) - 2.5) / 3, 0, 1);
        if (trace.id !== vise) voulue *= proche;
        trace.presence += (voulue - trace.presence) * amortissementPresence;
```

Le coefficient et la mise à jour de présence gardent la même formule dans les deux modes.
Compter les évaluations de ce coefficient par image pour vérifier la disparition des répétitions.

## 5. Écriture synchrone du journal

**Avant** (`src/server/journal.ts:55–65`)

```ts
  return {
    lire: () => ecritures.map((ecriture) => ({ ...ecriture })),
    ajouter(ecriture) {
      const ligne = `${separateurNecessaire ? '\n' : ''}${JSON.stringify(ecriture)}\n`;
      // Si l'ajout est interrompu, le prochain commence sur une ligne distincte.
      separateurNecessaire = true;
      appendFileSync(chemin, ligne, 'utf8');
      separateurNecessaire = false;
      ecritures.push({ ...ecriture });
    },
  };
```

L'ouverture, les visites acceptées et les promesses sont écrites à `src/core/musee.ts:26`,
`src/core/musee.ts:104` et `src/core/musee.ts:125`. Le script de mesure compte des appels de
lecture. Le temps passé à attendre les écritures reste à mesurer.

**Après** (`src/core/types.ts`)

Ajouter ces types au contrat du journal. Paramétrer `Musee` et remplacer les signatures de ses
deux méthodes d'écriture (lignes 103, 109 et 112). Les autres membres gardent leurs types.

```ts
export interface JournalAsynchrone extends Pick<Journal, 'lire'> {
  ajouter(ecriture: Ecriture): Promise<void>;
}

export type ResultatMutation<Asynchrone extends boolean, T> =
  Asynchrone extends true ? Promise<T> : T;

export interface Musee<Asynchrone extends boolean = false> {
  // … membres de lecture existants
  raviver(
    id: string,
    demande: { session: string; provenance: Provenance },
  ): ResultatMutation<Asynchrone, ReponseRavivage>;
  promettre(id: string): ResultatMutation<Asynchrone, boolean>;
}
```

**Après** (`src/core/musee.ts`)

Ajouter les types `JournalAsynchrone`, `Provenance`, `ReponseRavivage` et
`ResultatMutation` aux imports. Remplacer le début de `creerMusee` (lignes 18–26) par
ce bloc. Le corps existant à partir de `const catalogue` devient le corps de
`creerMuseeAvec`.

```ts
type OptionsMusee = { horloge?: () => number; ouvertLe?: number };
type Mutation<T> = Generator<Ecriture, T, void>;
type Executer<Asynchrone extends boolean> = <T>(
  mutation: Mutation<T>,
) => ResultatMutation<Asynchrone, T>;

function lireOuverture(journal: Pick<Journal, 'lire'>, options: OptionsMusee) {
  const horloge = options.horloge ?? Date.now;
  const ecritures = journal.lire();
  const ouverture = ecritures.find((ecriture) => ecriture.genre === 'ouverture');
  const ouvertLe = ouverture?.quand ?? options.ouvertLe ?? horloge();
  return { horloge, ecritures, ouverture, ouvertLe };
}

export function creerMusee(journal: Journal, options: OptionsMusee = {}): Musee {
  const etat = lireOuverture(journal, options);
  if (!etat.ouverture) journal.ajouter({ genre: 'ouverture', quand: etat.ouvertLe });
  return creerMuseeAvec<false>(etat, <T>(mutation: Mutation<T>): T => {
    let etape = mutation.next();
    while (!etape.done) {
      journal.ajouter(etape.value);
      etape = mutation.next();
    }
    return etape.value;
  });
}

export async function creerMuseeAsynchrone(
  journal: JournalAsynchrone,
  options: OptionsMusee = {},
): Promise<Musee<true>> {
  const etat = lireOuverture(journal, options);
  if (!etat.ouverture) await journal.ajouter({ genre: 'ouverture', quand: etat.ouvertLe });
  let file: Promise<void> = Promise.resolve();
  return creerMuseeAvec<true>(etat, <T>(mutation: Mutation<T>): Promise<T> => {
    const operation = file.then(async () => {
      let etape = mutation.next();
      while (!etape.done) {
        await journal.ajouter(etape.value);
        etape = mutation.next();
      }
      return etape.value;
    });
    file = operation.then(
      () => undefined,
      () => undefined,
    );
    return operation;
  });
}

function creerMuseeAvec<Asynchrone extends boolean>(
  { horloge, ecritures, ouvertLe }: ReturnType<typeof lireOuverture>,
  executer: Executer<Asynchrone>,
): Musee<Asynchrone> {
```

Déplacer les corps de `raviver` et `promettre` juste avant le `return` du musée
(ligne 73), sous ces formes. Les règles et les mises à jour restent dans les mêmes blocs.

```ts
function* raviver(
  id: string,
  { session, provenance }: { session: string; provenance: Provenance },
): Mutation<ReponseRavivage> {
  const maintenant = horloge();
  const souvenir = catalogue.get(id);
  const cle = JSON.stringify([session, id]);
  for (const [cleRecente, quand] of recents) {
    if (maintenant - quand >= DUREE_REPETITION) recents.delete(cleRecente);
  }
  acceptes = acceptes.filter((quand) => maintenant - quand < MINUTE);
  const resultat = deciderRavivage({
    connu: souvenir !== undefined,
    dernierDeLaSession: recents.get(cle),
    acceptesDansLaMinute: acceptes.length,
    maintenant,
  });
  if (!souvenir) return { resultat };
  if (resultat !== 'accepte') {
    return { resultat, etat: situationDe(souvenir, memoire(maintenant), maintenant) };
  }

  const visite = { id: `v${dernierRang + 1}`, souvenir: id, quand: maintenant, provenance };
  yield { genre: 'visite', ...visite };
  dernierRang += 1;
  compter(visite);
  recents.set(cle, maintenant);
  acceptes.push(maintenant);
  return { resultat, visite: visite.id, etat: situationDe(souvenir, memoire(maintenant), maintenant) };
}

function* promettre(id: string): Mutation<boolean> {
  if (!catalogue.has(id)) return false;
  yield { genre: 'promesse', souvenir: id, quand: horloge() };
  compterPromesse(id);
  return true;
}
```

Dans l'objet retourné, remplacer les deux anciennes méthodes par ces entrées.

```ts
raviver: (id, demande) => executer(raviver(id, demande)),
promettre: (id) => executer(promettre(id)),
```

La file attend la fin d'une mutation avant d'évaluer la suivante. L'attente couvre la décision,
l'attribution de l'identifiant, l'écriture et la mise à jour en mémoire. Un échec interrompt la
mutation avant sa publication, rejette sa promesse et libère la file. Le constructeur synchrone
reste disponible pour les usages actuels de `creerMusee` et `journalSurFichier`.

**Après** (`src/server/journal.ts`)

Importer `appendFile` depuis `node:fs/promises` et `creerMuseeAsynchrone` depuis
`../core/musee.ts`. Renommer la déclaration de la ligne 33 en
`function ouvrirJournal(dossier: string) {`. Conserver l'ouverture, la lecture et la
récupération des lignes (34–53), puis remplacer le retour par celui-ci.

```ts
return {
  chemin,
  lire: () => ecritures.map((ecriture) => ({ ...ecriture })),
  preparer(ecriture: Ecriture): string {
    const ligne = `${separateurNecessaire ? '\n' : ''}${JSON.stringify(ecriture)}\n`;
    separateurNecessaire = true;
    return ligne;
  },
  confirmer(ecriture: Ecriture): void {
    separateurNecessaire = false;
    ecritures.push({ ...ecriture });
  },
};
```

Ajouter les deux adaptateurs à la suite. La version utilisée par le serveur attend
`appendFile` avant de confirmer l'entrée. En cas d'échec, la prochaine tentative garde le
séparateur prévu pour les écritures interrompues.

```ts
export function journalSurFichier(dossier = process.env.DOSSIER_DONNEES ?? 'donnees'): Journal {
  const journal = ouvrirJournal(dossier);
  return {
    lire: journal.lire,
    ajouter(ecriture) {
      appendFileSync(journal.chemin, journal.preparer(ecriture), 'utf8');
      journal.confirmer(ecriture);
    },
  };
}

export function museeSurFichier(
  ouvertLe?: number,
  dossier = process.env.DOSSIER_DONNEES ?? 'donnees',
): Promise<Musee<true>> {
  const journal = ouvrirJournal(dossier);
  return creerMuseeAsynchrone(
    {
      lire: journal.lire,
      async ajouter(ecriture) {
        await appendFile(journal.chemin, journal.preparer(ecriture), 'utf8');
        journal.confirmer(ecriture);
      },
    },
    { ouvertLe },
  );
}
```

Importer aussi le type `Musee` dans ce fichier. Dans le serveur, accepter les deux versions de
`Musee` en utilisant `Musee<boolean>` dans `src/server/app.ts:12`,
`src/server/defis.ts:52`, `src/server/routes-musee.ts:28` et `src/defis/types.ts:28`.
Employer ce même type pour les paramètres des lecteurs dans
`src/defis/curl-moi-ca/ecrans.ts:17`, `src/defis/curl-moi-ca/ecrans.ts:52`,
`src/defis/curl-moi-ca/ecrans.ts:82`, `src/defis/curl-moi-ca/ecrans.ts:110`,
`src/defis/curl-moi-ca/ecrans.ts:158`, `src/defis/data-detective/resultat.ts:19`
et `src/defis/ia-qu-a-demander/server.ts:19`.

Dans `src/server/main.ts`, importer `museeSurFichier` à la place de
`journalSurFichier` et retirer l'import de `creerMusee`. Remplacer la ligne 28.

```ts
const musee = await museeSurFichier(ouvertLe);
```

Dans `src/server/routes-musee.ts`, remplacer la ligne 43. Les statuts HTTP qui suivent
restent identiques et le rejet d'écriture remonte au gestionnaire d'erreurs de Hono.

```ts
const reponse = await musee.raviver(id, { session: sessionDe(c), provenance });
```

Vérifier deux mutations concurrentes, puis un échec d'écriture suivi d'un succès. Contrôler
l'ordre du JSONL, la numérotation des visites, les promesses, et l'absence de mise à jour
publique après l'échec. Comparer les temps d'attente et la réactivité des routes de lecture
pendant les écritures.

## Observation. Actualisation périodique de la mémoire

**Extrait** (`src/web/memoire.tsx:116–125`)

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
    document.addEventListener('visibilitychange', auRetour);
```

`PERIODE` vaut 30 000 ms (`src/web/memoire.tsx:22`). Le GET
(`src/web/memoire.tsx:100`) part au montage, lors d'un déclenchement du minuteur si l'onglet
est visible, et au retour à l'onglet. En arrière-plan, le minuteur continue de se déclencher
à la cadence du navigateur et la garde de visibilité empêche le GET périodique. Le POST de
ravivage est un autre site d'appel (`src/web/memoire.tsx:137–138`). La fréquence nécessaire
à la fraîcheur de l'état reste à établir avant de proposer une modification.
