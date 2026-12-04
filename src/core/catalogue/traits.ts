import type { Point } from '../types.ts';

export const NB_POINTS = 128;
const PAS_COURBE = 4096;
const TOUR = 2 * Math.PI;

function arrondir(valeur: number): number {
  return Math.round(valeur * 1000) / 1000 || 0;
}

function reechantillonner(points: readonly Point[]): Point[] {
  const premier = points[0];
  if (!premier) throw new RangeError('Un trait doit contenir au moins un point.');

  const segments: { debut: Point; fin: Point; longueur: number; cumul: number }[] = [];
  let total = 0;
  let echelle = Math.max(1, ...premier.map(Math.abs));
  let precedent = premier;
  for (const point of points.slice(1)) {
    const longueur = Math.hypot(
      point[0] - precedent[0],
      point[1] - precedent[1],
      point[2] - precedent[2],
    );
    if (longueur === 0) continue;
    total += longueur;
    segments.push({ debut: precedent, fin: point, longueur, cumul: total });
    echelle = Math.max(echelle, ...point.map(Math.abs));
    precedent = point;
  }

  let index = 0;
  return Array.from({ length: NB_POINTS }, (_, i): Point => {
    const cible = (i / (NB_POINTS - 1)) * total;
    let segment = segments[index];
    while (segment && segment.cumul < cible) {
      segment = segments[++index];
    }
    if (!segment)
      return premier.map((valeur) => arrondir(valeur / echelle)) as [number, number, number];
    const part = 1 - (segment.cumul - cible) / segment.longueur;
    const coordonnee = (axe: 0 | 1 | 2) =>
      arrondir((segment.debut[axe] + (segment.fin[axe] - segment.debut[axe]) * part) / echelle);
    return [coordonnee(0), coordonnee(1), coordonnee(2)];
  });
}

function courbe(pointA: (t: number) => Point): Point[] {
  return reechantillonner(Array.from({ length: PAS_COURBE + 1 }, (_, i) => pointA(i / PAS_COURBE)));
}

/** Le gazouillis décrit six tours autour de l'axe x et s'éteint en fin de trait. */
export function onde(amplitude = 0.72): Point[] {
  const pic = 0.88;
  const frequenceInitiale = 35 / 150;
  const acceleration = (1 - frequenceInitiale) / (2 * pic);
  const phaseAuPic = frequenceInitiale * pic + acceleration * pic * pic;
  const phaseTotale = phaseAuPic + 1 - pic;
  return courbe((t) => {
    const rayon =
      amplitude * (t <= pic ? 0.08 + 0.92 * (t / pic) ** 2.5 : ((1 - t) / (1 - pic)) ** 4);
    const phaseBrute =
      t <= pic ? frequenceInitiale * t + acceleration * t * t : phaseAuPic + t - pic;
    const phase = 6 * TOUR * (phaseBrute / phaseTotale);
    return [2 * t - 1, rayon * Math.sin(phase), rayon * Math.cos(phase)];
  });
}

/**
 * Le même gazouillis à plat, lisible de face : huit oscillations dont la
 * fréquence et l'amplitude montent, puis s'éteignent d'un coup.
 */
export function signal(amplitude = 0.8): Point[] {
  if (!Number.isFinite(amplitude) || amplitude <= 0 || amplitude > 1) {
    throw new RangeError("L'amplitude du signal est comprise entre 0 et 1.");
  }
  const pic = 0.8;
  const depart = 3;
  const montee = 11;
  const phaseAuPic = depart * pic + (montee * pic) / 3;
  return courbe((t) => {
    const x = 2 * 0.95 * t - 0.95;
    const rayon =
      t <= pic
        ? amplitude * (0.15 + 0.85 * (t / pic) ** 2.2)
        : amplitude * Math.exp(-22 * (t - pic));
    const tours =
      t <= pic
        ? depart * t + (montee * t ** 3) / (3 * pic * pic)
        : phaseAuPic + (depart + montee) * (t - pic);
    return [x, rayon * Math.sin(TOUR * tours), 0.15 * (0.5 - x * x)];
  });
}

export function helice(tours = 3, rayon = 0.7): Point[] {
  return courbe((t) => [
    rayon * Math.cos(TOUR * tours * t),
    2 * t - 1,
    rayon * Math.sin(TOUR * tours * t),
  ]);
}

export function spirale(tours = 3, rayon = 0.9): Point[] {
  return courbe((t) => [
    rayon * t * Math.cos(TOUR * tours * t),
    rayon * t * Math.sin(TOUR * tours * t),
    t - 0.5,
  ]);
}

export function orbite(rayon = 0.9, aplatissement = 0.55, inclinaison = Math.PI / 5): Point[] {
  return courbe((t) => {
    const hauteur = rayon * aplatissement * Math.sin(TOUR * t);
    return [
      rayon * Math.cos(TOUR * t),
      hauteur * Math.cos(inclinaison),
      hauteur * Math.sin(inclinaison),
    ];
  });
}

/** Échantillons par segment de chemin, avant le rééchantillonnage final. */
const PAS_SEGMENT = 96;
/** Au-delà de cet angle (en radians), la jonction de deux segments est un angle vif. */
const ANGLE_VIF = 0.35;

type Point2 = [number, number];

/** Nombre de valeurs attendues après chaque commande. */
const ARITE: Readonly<Record<string, number>> = { M: 2, L: 2, Q: 4, C: 6, O: 5, Z: 0 };
/** Un arc ne fait pas plus de deux tours : au-delà, c'est une erreur de saisie. */
const ARC_MAX = 720;

/** Lit les nombres d'une commande de chemin : décimaux simples et finis, en nombre exact. */
function lireNombres(lettre: string, texte: string): number[] {
  const jetons = texte.split(/[\s,]+/).filter(Boolean);
  if (jetons.length !== ARITE[lettre]) {
    throw new RangeError(`La commande ${lettre} attend ${ARITE[lettre]} nombres.`);
  }
  return jetons.map((jeton) => {
    const valeur = Number(jeton);
    if (!/^-?(?:\d+\.?\d*|\.\d+)$/.test(jeton) || !Number.isFinite(valeur)) {
      throw new RangeError(`Nombre illisible dans le chemin : ${jeton}`);
    }
    return valeur;
  });
}

/**
 * Découpe un chemin en morceaux de polyligne, un par commande. Le crayon ne se
 * lève jamais : un trait de lumière est continu, donc un seul `M`, au début.
 */
function aplatir(chemin: string): Point2[][] {
  const commandes = chemin.trim().match(/[A-Za-z][^A-Za-z]*/g) ?? [];
  if (commandes.join('').length !== chemin.trim().length) {
    throw new RangeError('Un chemin commence par M.');
  }
  const morceaux: Point2[][] = [];
  let courant: Point2 | null = null;
  let depart: Point2 | null = null;
  for (const commande of commandes) {
    const lettre = commande[0]?.toUpperCase() ?? '';
    if (!(lettre in ARITE)) throw new RangeError(`Commande de chemin inconnue : ${lettre}`);
    const n = lireNombres(lettre, commande.slice(1));
    const v = (i: number) => n[i] ?? 0;
    if (lettre === 'M') {
      if (courant) throw new RangeError('Un trait ne lève pas le crayon : un seul M, au début.');
      courant = [v(0), v(1)];
      depart = courant;
      continue;
    }
    if (!courant || !depart) throw new RangeError('Un chemin commence par M.');
    const a: Point2 = courant;
    const morceau: Point2[] = [];
    if (lettre === 'L' || lettre === 'Z') {
      const b: Point2 = lettre === 'Z' ? depart : [v(0), v(1)];
      morceau.push(a, b);
    } else if (lettre === 'Q') {
      const c: Point2 = [v(0), v(1)];
      const b: Point2 = [v(2), v(3)];
      for (let i = 0; i <= PAS_SEGMENT; i++) {
        const t = i / PAS_SEGMENT;
        const u = 1 - t;
        morceau.push([
          u * u * a[0] + 2 * u * t * c[0] + t * t * b[0],
          u * u * a[1] + 2 * u * t * c[1] + t * t * b[1],
        ]);
      }
    } else if (lettre === 'C') {
      const c1: Point2 = [v(0), v(1)];
      const c2: Point2 = [v(2), v(3)];
      const b: Point2 = [v(4), v(5)];
      for (let i = 0; i <= PAS_SEGMENT; i++) {
        const t = i / PAS_SEGMENT;
        const u = 1 - t;
        morceau.push([
          u * u * u * a[0] + 3 * u * u * t * c1[0] + 3 * u * t * t * c2[0] + t * t * t * b[0],
          u * u * u * a[1] + 3 * u * u * t * c1[1] + 3 * u * t * t * c2[1] + t * t * t * b[1],
        ]);
      }
    } else if (lettre === 'O') {
      // Arc de cercle : centre, rayon, angle de départ et d'arrivée en degrés
      // (sens trigonométrique si l'arrivée est plus grande). Le crayon rejoint
      // d'abord le début de l'arc en ligne droite, s'il n'y est pas déjà.
      const [cx, cy, r, a0, a1] = [v(0), v(1), v(2), v(3), v(4)];
      if (Math.abs(a1 - a0) > ARC_MAX) throw new RangeError('Un arc fait deux tours au plus.');
      const angle = (degres: number) => (degres * Math.PI) / 180;
      const pas = Math.max(8, Math.ceil((Math.abs(a1 - a0) / 360) * PAS_SEGMENT * 2));
      const entree: Point2 = [cx + r * Math.cos(angle(a0)), cy + r * Math.sin(angle(a0))];
      if (Math.hypot(entree[0] - a[0], entree[1] - a[1]) > 1e-9) morceaux.push([a, entree]);
      for (let i = 0; i <= pas; i++) {
        const t = angle(a0 + ((a1 - a0) * i) / pas);
        morceau.push([cx + r * Math.cos(t), cy + r * Math.sin(t)]);
      }
    } else {
      throw new RangeError(`Commande de chemin inconnue : ${lettre}`);
    }
    const fin = morceau.at(-1);
    if (fin) courant = fin;
    morceaux.push(morceau);
  }
  if (!morceaux.length) throw new RangeError('Un trait doit contenir au moins un segment.');
  return morceaux;
}

function direction(a: Point2, b: Point2): number {
  return Math.atan2(b[1] - a[1], b[0] - a[0]);
}

function ecart(a: number, b: number): number {
  const d = Math.abs(a - b) % TOUR;
  return d > Math.PI ? TOUR - d : d;
}

/**
 * Répartit les points du trait le long du chemin. Chaque angle vif reçoit un
 * point exactement : le trait le garde net, au lieu de couper le coin.
 */
function repartir(polyligne: readonly Point2[], vifs: ReadonlySet<number>): Point2[] {
  const cumul: number[] = [0];
  for (let i = 1; i < polyligne.length; i++) {
    const a = polyligne[i - 1] as Point2;
    const b = polyligne[i] as Point2;
    cumul.push((cumul[i - 1] ?? 0) + Math.hypot(b[0] - a[0], b[1] - a[1]));
  }
  const total = cumul.at(-1) ?? 0;
  if (total === 0) return Array.from({ length: NB_POINTS }, () => polyligne[0] as Point2);
  const dernier = polyligne.length - 1;
  // Sans place pour un point par tronçon, on renonce aux angles vifs.
  const interieurs = [...vifs].filter((i) => i > 0 && i < dernier).sort((x, y) => x - y);
  const gardes = interieurs.length < NB_POINTS - 1 ? interieurs : [];
  const bornes = [0, ...gardes, dernier];
  const longueurs = bornes.slice(1).map((b, k) => (cumul[b] ?? 0) - (cumul[bornes[k] ?? 0] ?? 0));
  // Chaque tronçon reçoit des points en proportion de sa longueur, un au moins.
  const parts = longueurs.map((l) => Math.max(1, Math.round((l / total) * (NB_POINTS - 1))));
  let surplus = parts.reduce((s, p) => s + p, 0) - (NB_POINTS - 1);
  while (surplus !== 0) {
    const sens = surplus > 0 ? -1 : 1;
    // On retouche le tronçon dont la densité s'écarte le plus de la moyenne.
    let choix = 0;
    let meilleur = -Infinity;
    parts.forEach((p, k) => {
      if (sens < 0 && p <= 1) return;
      const densite = (longueurs[k] ?? 0) / (p + (sens > 0 ? 1 : -1));
      const score = sens > 0 ? densite : -densite;
      if (score > meilleur) {
        meilleur = score;
        choix = k;
      }
    });
    parts[choix] = (parts[choix] ?? 1) + sens;
    surplus += sens;
  }
  const sortie: Point2[] = [];
  let index = 0;
  bornes.slice(1).forEach((fin, k) => {
    const debut = bornes[k] ?? 0;
    const n = parts[k] ?? 1;
    const d0 = cumul[debut] ?? 0;
    const longueur = (cumul[fin] ?? 0) - d0;
    for (let j = 0; j < n; j++) {
      const cible = d0 + (longueur * j) / n;
      index = Math.max(index, debut);
      while (index < fin - 1 && (cumul[index + 1] ?? 0) < cible) index++;
      const a = polyligne[index] as Point2;
      const b = polyligne[index + 1] as Point2;
      const pas = (cumul[index + 1] ?? 0) - (cumul[index] ?? 0);
      const t = pas === 0 ? 0 : (cible - (cumul[index] ?? 0)) / pas;
      sortie.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]);
    }
  });
  sortie.push(polyligne.at(-1) as Point2);
  return sortie;
}

/**
 * Un trait dessiné comme un chemin SVG, d'un seul geste, dans le carré de -1 à 1,
 * l'axe y vers le haut. Commandes absolues : `M x y` (une seule fois, au
 * début), `L x y`, `Q cx cy x y`, `C c1x c1y c2x c2y x y`, `Z`, et
 * `O cx cy r départ arrivée` pour un arc de cercle (angles en degrés).
 *
 * Le dessin est posé sur une feuille légèrement bombée (`relief`) : il prend du
 * volume quand la scène tourne autour de lui, sans se déformer de face. Gardé
 * faible : la fiche dessine le trait en perspective oblique, et un relief fort
 * y courberait les lignes droites.
 */
export function plume(chemin: string, relief = 0.15): Point[] {
  if (!Number.isFinite(relief) || Math.abs(relief) > 1) {
    throw new RangeError('Le relief est un nombre entre -1 et 1.');
  }
  const morceaux = aplatir(chemin);
  const polyligne: Point2[] = [];
  const vifs = new Set<number>();
  for (const morceau of morceaux) {
    const debut = polyligne.length;
    const precedent = polyligne.at(-1);
    const suite = (precedent ? morceau.slice(1) : morceau).filter((p, i, liste) => {
      const avant = i === 0 ? precedent : liste[i - 1];
      return !avant || avant[0] !== p[0] || avant[1] !== p[1];
    });
    // Angle entre l'arrivée du morceau précédent et le départ de celui-ci.
    if (precedent && debut >= 2 && suite.length) {
      const entree = direction(polyligne[debut - 2] as Point2, precedent);
      const sortie = direction(precedent, suite[0] as Point2);
      if (ecart(entree, sortie) > ANGLE_VIF) vifs.add(debut - 1);
    }
    polyligne.push(...suite);
  }
  for (const [x, y] of polyligne) {
    if (Math.abs(x) > 1 + 1e-9 || Math.abs(y) > 1 + 1e-9) {
      throw new RangeError('Un trait tient dans le carré de -1 à 1.');
    }
  }
  return repartir(polyligne, vifs).map(([brut, y]): Point => {
    const x = limiter(brut);
    return [arrondir(x), arrondir(limiter(y)), arrondir(relief * (0.5 - x * x))];
  });
}

function limiter(valeur: number): number {
  return Math.min(1, Math.max(-1, valeur));
}

/** Rayon des coudes d'un contour, dans le cube du trait (de -1 à 1). */
export const RAYON_COUDE = 0.14;
const PAS_COUDE = 12;

function egaux(a: Point, b: Point): boolean {
  return a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
}

function vers(depuis: Point, cible: Point, distance: number): Point {
  const longueur = Math.hypot(cible[0] - depuis[0], cible[1] - depuis[1], cible[2] - depuis[2]);
  const part = longueur === 0 ? 0 : distance / longueur;
  return [
    depuis[0] + (cible[0] - depuis[0]) * part,
    depuis[1] + (cible[1] - depuis[1]) * part,
    depuis[2] + (cible[2] - depuis[2]) * part,
  ];
}

/** Le coude qui remplace le sommet `b`, entre les segments venant de `a` et allant vers `c`. */
function coude(a: Point, b: Point, c: Point, rayon: number): Point[] {
  const ab = Math.hypot(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
  const bc = Math.hypot(c[0] - b[0], c[1] - b[1], c[2] - b[2]);
  const r = Math.min(rayon, 0.45 * ab, 0.45 * bc);
  if (r <= 0) return [b];
  const entree = vers(b, a, r);
  const sortie = vers(b, c, r);
  // Courbe de Bézier quadratique : le sommet sert de point de contrôle.
  return Array.from({ length: PAS_COUDE + 1 }, (_, i): Point => {
    const t = i / PAS_COUDE;
    const u = 1 - t;
    return [
      u * u * entree[0] + 2 * u * t * b[0] + t * t * sortie[0],
      u * u * entree[1] + 2 * u * t * b[1] + t * t * sortie[1],
      u * u * entree[2] + 2 * u * t * b[2] + t * t * sortie[2],
    ];
  });
}

/**
 * Un trait dessiné point par point, comme un tube de néon qu'on plie : il passe
 * par chaque point, et chaque angle devient un coude arrondi. Un point écrit
 * deux fois de suite garde un angle vif. Un contour qui revient à son premier
 * point est fermé, et ce point-là est arrondi aussi.
 */
export function contour(points: readonly Point[], rayon = RAYON_COUDE): Point[] {
  const premier = points[0];
  if (!premier) throw new RangeError('Un trait doit contenir au moins un point.');
  const sommets: { point: Point; vif: boolean }[] = [];
  for (const point of points) {
    const dernier = sommets.at(-1);
    if (dernier && egaux(dernier.point, point)) dernier.vif = true;
    else sommets.push({ point, vif: false });
  }
  const n = sommets.length;
  const ferme = n > 3 && egaux(premier, points.at(-1) ?? premier) && !sommets[0]?.vif;
  if (n < 3) return reechantillonner(sommets.map((s) => s.point));

  const trace: Point[] = [];
  const sommet = (i: number) => (sommets[i] as { point: Point; vif: boolean }).point;
  if (ferme) {
    // Le départ est arrondi entre l'avant-dernier point et le deuxième.
    const debut = coude(sommet(n - 2), premier, sommet(1), rayon);
    trace.push(...debut.slice(Math.floor(debut.length / 2)));
  } else {
    trace.push(premier);
  }
  for (let i = 1; i < n - 1; i++) {
    const s = sommets[i] as { point: Point; vif: boolean };
    if (s.vif) trace.push(s.point);
    else trace.push(...coude(sommet(i - 1), s.point, sommet(i + 1), rayon));
  }
  if (ferme) {
    const fin = coude(sommet(n - 2), premier, sommet(1), rayon);
    trace.push(...fin.slice(0, Math.floor(fin.length / 2) + 1));
  } else {
    trace.push(sommet(n - 1));
  }
  return reechantillonner(trace);
}
