import type { Etape } from './guide.ts';
import {
  type Disposition,
  ESCALIER_BAS,
  ETAGE,
  type Exposition,
  lacetVers,
  PALIER,
  PAS_COLONNES,
  RETOURS,
  TREMIE_RETOUR,
  X_ATRIUM,
  YEUX,
  Z_FOND,
  Z_VESTIBULE,
} from './plan.ts';

/**
 * Le travelling de la visite guidée : un chemin invisible que la caméra suit sans à-coups,
 * du parvis jusqu'au dernier souvenir. Ce module ne connaît pas three.js : il trace le
 * chemin dans le plan de l'édifice (plan.ts), le lisse et dit où est l'œil à chaque
 * instant. La scène (edifice.ts) s'y conforme ; guide.ts en tire la durée de chaque trajet.
 *
 * Le chemin ne passe que par des points sûrs : l'allée de chaque aile, les intervalles de
 * la colonnade, le bord des balcons, le vide de l'atrium où l'on s'élève d'un étage à
 * l'autre, l'escalier d'honneur. Entre deux souvenirs, on prend le plus court chemin dans
 * ce réseau ; une courbe de Catmull-Rom centripète passe ensuite par tous ses points. La
 * vitesse varie le long du chemin : lente devant les souvenirs, plus vive dans l'atrium.
 */

export interface Point {
  x: number;
  y: number;
  z: number;
}

/** Où l'on regarde : le lacet (0 regarde vers −z) et le tangage (positif : vers le haut). */
export interface Regard {
  lacet: number;
  tangage: number;
}

/** Un point de passage de l'œil, la vitesse à laquelle on y passe (m/s), et le regard imposé. */
export interface Repere {
  p: Point;
  vitesse: number;
  regard?: Regard;
}

/** L'œil à un instant du travelling. */
export interface Oeil extends Point, Regard {}

export interface Travelling {
  /** La durée naturelle du chemin, en secondes. */
  duree: number;
  /** L'œil à l'instant `t` (secondes), borné au début et à la fin. */
  a(t: number): Oeil;
}

// ---------- Les lieux du chemin ----------

/** L'allée de chaque aile, entre la colonnade et les vitrines. */
const X_ALLEE = 19.5;
/** Le bord des balcons, côté atrium (au rez-de-chaussée : le sol de l'atrium). */
const X_BALCON_CHEMIN = 7.5;
/** Au-dessus du vide de l'atrium, assez loin des rambardes. */
const X_VIDE = 4.5;
/** Où se tenir en arrivant devant un souvenir, avant de s'en approcher. */
const RECUL_ARRIVEE = 1.8;
/** Le regard posé sur un souvenir : un peu levé, comme dans la visite libre. */
const TANGAGE_SOUVENIR = 0.1;

const VITESSE = {
  souvenir: 0.8,
  pas: 3.4,
  allee: 7,
  colonnade: 5,
  balcon: 6.5,
  vide: 8.5,
  escalier: 4.6,
} as const;
/** La tête tourne au plus à cette vitesse (rad/s) : dans un virage, on ralentit. */
const ROTATION_MAX = 1.1;
/** L'accélération et le freinage (m/s²) : on part et l'on s'arrête en douceur. */
const ACCELERATION = 2.2;

/** Les intervalles de la colonnade : entre deux colonnes, tous les six mètres. */
const INTERVALLES: number[] = [];
for (let z = Z_VESTIBULE - 3 - PAS_COLONNES / 2; z > Z_FOND + 2; z -= PAS_COLONNES) {
  INTERVALLES.push(z);
}

function oeil(etage: number): number {
  return etage * ETAGE + YEUX;
}

/** À droite, aux étages, le second escalier occupe l'aile entre z = −48 et −68. */
function colonnadeOuverte(etage: number, cote: number, z: number): boolean {
  return !(cote > 0 && etage >= 1 && z < -46 && z > -72);
}

/**
 * Le bord de l'atrium : au rez-de-chaussée, ni dans l'escalier d'honneur, ni sous ses
 * volées de retour, ni contre ses braseros ; au premier, pas au-dessus de la trémie où
 * montent les volées de retour.
 */
function atriumOuvert(etage: number, z: number): boolean {
  if (etage === 0) return !(z < -46 && z > -66);
  if (etage === 1) return !(z < RETOURS.zHaut && z > TREMIE_RETOUR.z0 - 0.5);
  return true;
}

/** Traverser l'atrium d'un bord à l'autre, au même étage. */
function traverseeOuverte(etage: number, z: number): boolean {
  return etage > 0 || z > -46 || z < -66;
}

/**
 * Monter d'un étage dans le vide : jamais à travers l'escalier ni une passerelle, et pas
 * contre le mur du vestibule, qui ferme les étages du côté de l'entrée.
 */
function monteeOuverte(etage: number, z: number): boolean {
  if (z > -26) return false;
  if (etage === 0) return z >= -45;
  return z >= -45 || (z <= -68 && z >= -76);
}

// ---------- Le réseau ----------

interface Noeud {
  id: string;
  p: Point;
  vitesse: number;
}

interface Reseau {
  noeuds: Map<string, Noeud>;
  liens: Map<string, Map<string, number>>;
}

function distance(a: Point, b: Point): number {
  return Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
}

function ajouter(r: Reseau, n: Noeud): void {
  r.noeuds.set(n.id, n);
  if (!r.liens.has(n.id)) r.liens.set(n.id, new Map());
}

function relier(r: Reseau, a: string, b: string): void {
  const na = r.noeuds.get(a);
  const nb = r.noeuds.get(b);
  if (!na || !nb || a === b) return;
  const d = distance(na.p, nb.p);
  r.liens.get(a)?.set(b, d);
  r.liens.get(b)?.set(a, d);
}

const allee = (e: number, c: number, z: number) => `allee:${e}:${c}:${z}`;
const colonnade = (e: number, c: number, z: number) => `colonnade:${e}:${c}:${z}`;
const balcon = (e: number, c: number, z: number) => `balcon:${e}:${c}:${z}`;
const vide = (e: number, c: number, z: number) => `vide:${e}:${c}:${z}`;
const HALL = 'hall';
const PIED = 'pied-escalier';

/** Le réseau fixe : les allées, la colonnade, les balcons, le vide, l'escalier d'honneur. */
function reseauFixe(): Reseau {
  const r: Reseau = { noeuds: new Map(), liens: new Map() };
  const etages = [0, 1, 2];
  const cotes = [-1, 1];
  // Tous les lieux d'abord : un lien vers un lieu pas encore posé serait perdu.
  for (const e of etages) {
    const y = oeil(e);
    for (const c of cotes) {
      for (const z of INTERVALLES) {
        ajouter(r, { id: allee(e, c, z), p: { x: c * X_ALLEE, y, z }, vitesse: VITESSE.allee });
        if (colonnadeOuverte(e, c, z)) {
          const p = { x: c * X_ATRIUM, y, z };
          ajouter(r, { id: colonnade(e, c, z), p, vitesse: VITESSE.colonnade });
        }
        if (atriumOuvert(e, z)) {
          const pb = { x: c * X_BALCON_CHEMIN, y, z };
          ajouter(r, { id: balcon(e, c, z), p: pb, vitesse: VITESSE.balcon });
          const pv = { x: c * X_VIDE, y: y + 0.8, z };
          ajouter(r, { id: vide(e, c, z), p: pv, vitesse: VITESSE.vide });
        }
      }
    }
  }
  for (const e of etages) {
    for (const c of cotes) {
      // Le long de l'aile, de l'allée, du balcon, du vide : d'un intervalle au suivant.
      INTERVALLES.forEach((z, i) => {
        const suivant = INTERVALLES[i + 1];
        if (suivant === undefined) return;
        for (const nom of [allee, balcon, vide]) relier(r, nom(e, c, z), nom(e, c, suivant));
      });
      // De l'aile vers l'atrium, entre deux colonnes.
      for (const z of INTERVALLES) {
        relier(r, allee(e, c, z), colonnade(e, c, z));
        relier(r, colonnade(e, c, z), balcon(e, c, z));
        relier(r, balcon(e, c, z), vide(e, c, z));
      }
    }
    for (const z of INTERVALLES) {
      if (traverseeOuverte(e, z)) relier(r, vide(e, -1, z), vide(e, 1, z));
      if (e < 2 && monteeOuverte(e, z)) {
        for (const c of cotes) {
          relier(r, vide(e, c, z), vide(e + 1, c, z));
          relier(r, vide(e, c, z), vide(e + 1, -c, z));
        }
      }
    }
  }
  // Le hall, au sortir du vestibule ; le pied de l'escalier d'honneur, et l'escalier
  // lui-même : la volée centrale, le palier, les volées de retour, le premier étage.
  ajouter(r, { id: HALL, p: { x: 0, y: 1.9, z: -19 }, vitesse: VITESSE.balcon });
  ajouter(r, { id: PIED, p: { x: 0, y: 1.9, z: -44 }, vitesse: VITESSE.escalier });
  // Les yeux un peu au-dessus de la hauteur d'homme : jamais la tête dans les marches.
  const y = (sol: number) => sol + YEUX + 0.3;
  const milieuCentral = (ESCALIER_BAS.zBas + ESCALIER_BAS.zHaut) / 2;
  const milieuPalier = (PALIER.z0 + PALIER.z1) / 2;
  const marches: Point[] = [
    { x: 0, y: y(0), z: ESCALIER_BAS.zBas + 0.5 },
    { x: 0, y: y(PALIER.y / 2), z: milieuCentral },
    { x: 0, y: y(PALIER.y), z: milieuPalier },
  ];
  marches.forEach((p, i) => {
    ajouter(r, { id: `escalier:${i}`, p, vitesse: VITESSE.escalier });
    if (i > 0) relier(r, `escalier:${i - 1}`, `escalier:${i}`);
  });
  relier(r, PIED, 'escalier:0');
  // Du palier, une volée de retour de chaque côté remonte vers l'entrée jusqu'au premier.
  const xRetour = (RETOURS.x0 + RETOURS.x1) / 2;
  const milieuRetour = (RETOURS.zBas + RETOURS.zHaut) / 2;
  for (const c of [-1, 1]) {
    const retour: Point[] = [
      { x: c * xRetour, y: y(PALIER.y), z: milieuPalier },
      { x: c * xRetour, y: y((PALIER.y + ETAGE) / 2), z: milieuRetour },
      { x: c * xRetour, y: oeil(1), z: RETOURS.zHaut + 1.5 },
    ];
    retour.forEach((p, i) => {
      ajouter(r, { id: `retour:${c}:${i}`, p, vitesse: VITESSE.escalier });
      relier(
        r,
        i === 0 ? `escalier:${marches.length - 1}` : `retour:${c}:${i - 1}`,
        `retour:${c}:${i}`,
      );
    });
    const haut = `retour:${c}:${retour.length - 1}`;
    relier(r, haut, balcon(1, c, -45));
    relier(r, haut, colonnade(1, c, -45));
  }
  relier(r, HALL, PIED);
  const [premier] = INTERVALLES;
  for (const c of [-1, 1]) {
    if (premier !== undefined) {
      relier(r, HALL, vide(0, c, premier));
      relier(r, HALL, balcon(0, c, premier));
    }
    relier(r, PIED, vide(0, c, -45));
    relier(r, PIED, balcon(0, c, -45));
  }
  return r;
}

let fixe: Reseau | null = null;

/** Le réseau, avec des souvenirs posés dans leur allée : chacun relié à toute son allée. */
function reseauAvec(stations: { id: string; e: Exposition }[]): Reseau {
  fixe ??= reseauFixe();
  const r: Reseau = { noeuds: new Map(fixe.noeuds), liens: new Map() };
  for (const [id, liens] of fixe.liens) r.liens.set(id, new Map(liens));
  for (const { id, e } of stations) {
    ajouter(r, { id, p: dansAllee(e), vitesse: VITESSE.pas });
    const c = cote(e);
    for (const z of INTERVALLES) relier(r, id, allee(e.etage, c, z));
  }
  // Deux souvenirs de la même aile : on longe l'allée de l'un à l'autre.
  const [a, b] = stations;
  if (a && b && a.e.etage === b.e.etage && cote(a.e) === cote(b.e)) relier(r, a.id, b.id);
  return r;
}

/** Le plus court chemin (Dijkstra) ; vide si l'arrivée est hors d'atteinte. */
function plusCourt(r: Reseau, depart: string, arrivee: string): Noeud[] {
  const dist = new Map<string, number>([[depart, 0]]);
  const avant = new Map<string, string>();
  const faits = new Set<string>();
  for (;;) {
    let courant: string | null = null;
    let meilleur = Number.POSITIVE_INFINITY;
    for (const [id, d] of dist) {
      if (!faits.has(id) && d < meilleur) {
        meilleur = d;
        courant = id;
      }
    }
    if (courant === null || courant === arrivee) break;
    faits.add(courant);
    for (const [voisin, cout] of r.liens.get(courant) ?? []) {
      const d = meilleur + cout;
      if (d < (dist.get(voisin) ?? Number.POSITIVE_INFINITY)) {
        dist.set(voisin, d);
        avant.set(voisin, courant);
      }
    }
  }
  if (!dist.has(arrivee)) return [];
  const ids = [arrivee];
  for (let id = avant.get(arrivee); id !== undefined; id = avant.get(id)) ids.unshift(id);
  return ids.flatMap((id) => {
    const n = r.noeuds.get(id);
    return n ? [n] : [];
  });
}

// ---------- Devant un souvenir ----------

function cote(e: Exposition): -1 | 1 {
  return e.x < 0 ? -1 : 1;
}

/** Dans l'allée, à hauteur du souvenir. */
function dansAllee(e: Exposition): Point {
  return { x: cote(e) * X_ALLEE, y: oeil(e.etage), z: e.z };
}

/**
 * Le regard posé sur le souvenir. `decalage` : sur un écran large, le cartel occupe la
 * droite, et le souvenir se range à gauche (le même cadrage que la visite libre).
 */
function regardSouvenir(e: Exposition, decalage: number): Regard {
  return { lacet: e.lacet - decalage, tangage: TANGAGE_SOUVENIR };
}

/** On arrive devant le souvenir un peu en retrait ; la lecture nous en approche. */
function arrivee(e: Exposition, decalage: number, vitesse: number = VITESSE.souvenir): Repere {
  const x = e.regard.x - cote(e) * RECUL_ARRIVEE;
  return { p: { x, y: oeil(e.etage), z: e.z }, vitesse, regard: regardSouvenir(e, decalage) };
}

/** Là où l'on se tient pour regarder le souvenir, à la fin de la lecture. */
function devant(e: Exposition, decalage: number, vitesse: number = VITESSE.souvenir): Repere {
  const p = { x: e.regard.x, y: oeil(e.etage), z: e.z };
  return { p, vitesse, regard: regardSouvenir(e, decalage) };
}

// ---------- Les chemins de la visite ----------

function regardVers(p: Point, cible: Point): Regard {
  return {
    lacet: lacetVers(p.x, p.z, cible.x, cible.z),
    tangage: Math.atan2(cible.y - p.y, Math.hypot(cible.x - p.x, cible.z - p.z)),
  };
}

/**
 * Le plan d'ouverture, dehors : de haut et de loin, la façade entière ; puis on descend
 * sur le parvis, on gravit l'escalier, on passe les portes et le vestibule.
 */
function ouverture(): Repere[] {
  const facade = { x: 0, y: 13, z: 0 };
  const plans: [Point, number, Point | null][] = [
    [{ x: -26, y: 20, z: 112 }, 7, facade],
    [{ x: -12, y: 8, z: 70 }, 10, { x: 0, y: 9, z: 0 }],
    [{ x: 0, y: -1.2, z: 40 }, 7, { x: 0, y: 5, z: 0 }],
    [{ x: 0, y: -1.4, z: 25 }, 5, { x: 0, y: 4, z: 0 }],
    [{ x: 0, y: 0.7, z: 15 }, 4.2, { x: 0, y: 3.5, z: 0 }],
    [{ x: 0, y: 1.9, z: 6 }, 3.8, { x: 0, y: 2.6, z: -20 }],
    [{ x: 0, y: 1.9, z: -2 }, 4, null],
    [{ x: 0, y: 1.9, z: -11 }, 5, null],
  ];
  return plans.map(([p, vitesse, cible]) =>
    cible ? { p, vitesse, regard: regardVers(p, cible) } : { p, vitesse },
  );
}

const DEPART = 'depart';
const ARRIVEE = 'arrivee';

/**
 * Les nœuds du chemin, devenus des repères. Dans l'allée, à hauteur d'un souvenir, on le
 * regarde : en le quittant, on recule les yeux encore sur lui ; en arrivant, on le voit
 * venir au lieu de fixer le mur du fond.
 */
function noeudsEnReperes(noeuds: Noeud[], regards: Record<string, Regard> = {}): Repere[] {
  return noeuds.map((n) => {
    const regard = regards[n.id];
    return regard ? { p: n.p, vitesse: n.vitesse, regard } : { p: n.p, vitesse: n.vitesse };
  });
}

/**
 * Le trajet jusqu'au souvenir `vers` : depuis le souvenir `de`, ou depuis le dehors
 * (`de` absent), par le plan d'ouverture.
 */
export function cheminVers(de: Exposition | null, vers: Exposition, decalage = 0): Repere[] {
  const enArrivant = { [ARRIVEE]: regardSouvenir(vers, decalage) };
  if (!de) {
    const r = reseauAvec([{ id: ARRIVEE, e: vers }]);
    return [
      ...ouverture(),
      ...noeudsEnReperes(plusCourt(r, HALL, ARRIVEE), enArrivant),
      arrivee(vers, decalage),
    ];
  }
  const r = reseauAvec([
    { id: DEPART, e: de },
    { id: ARRIVEE, e: vers },
  ]);
  const regards = { ...enArrivant, [DEPART]: regardSouvenir(de, decalage) };
  return [
    devant(de, decalage),
    ...noeudsEnReperes(plusCourt(r, DEPART, ARRIVEE), regards),
    arrivee(vers, decalage),
  ];
}

/** La lecture : on s'approche lentement du souvenir, pendant tout le temps du cartel. */
export function cheminLecture(vers: Exposition, decalage = 0): Repere[] {
  const a = arrivee(vers, decalage, 0.1);
  const b = devant(vers, decalage, 0.1);
  const milieu: Point = {
    x: (a.p.x + b.p.x) / 2,
    y: (a.p.y + b.p.y) / 2,
    z: (a.p.z + b.p.z) / 2,
  };
  return [a, { p: milieu, vitesse: 0.2, regard: regardSouvenir(vers, decalage) }, b];
}

/**
 * Le dernier plan : on quitte le dernier souvenir et l'on s'arrête au bord de l'atrium,
 * le regard levé vers la verrière, les pieds sur un sol où l'on peut ensuite marcher.
 */
export function cheminFin(de: Exposition, decalage = 0): Repere[] {
  const c = cote(de);
  const ouverts = INTERVALLES.filter(
    (z) => colonnadeOuverte(de.etage, c, z) && atriumOuvert(de.etage, z),
  );
  const z = ouverts.reduce(
    (meilleur, z2) => (Math.abs(z2 - de.z) < Math.abs(meilleur - de.z) ? z2 : meilleur),
    ouverts[0] ?? -21,
  );
  const r = reseauAvec([{ id: DEPART, e: de }]);
  const chemin = noeudsEnReperes(plusCourt(r, DEPART, balcon(de.etage, c, z)), {
    [DEPART]: regardSouvenir(de, decalage),
  });
  const fin = chemin.pop();
  if (!fin) return [devant(de, decalage)];
  const cible = { x: -c * 10, y: fin.p.y + 7, z: z - 10 };
  return [
    devant(de, decalage),
    ...chemin,
    { p: fin.p, vitesse: VITESSE.souvenir, regard: regardVers(fin.p, cible) },
  ];
}

// ---------- La courbe ----------

const EPSILON = 1e-3;

/** Catmull-Rom centripète (Barry et Goldman) entre p1 et p2, `u` de 0 à 1. */
function catmullRom(p0: Point, p1: Point, p2: Point, p3: Point, u: number): Point {
  const t1 = Math.max(EPSILON, Math.sqrt(distance(p0, p1)));
  const t2 = t1 + Math.max(EPSILON, Math.sqrt(distance(p1, p2)));
  const t3 = t2 + Math.max(EPSILON, Math.sqrt(distance(p2, p3)));
  const t = t1 + (t2 - t1) * u;
  const mel = (a: Point, b: Point, ta: number, tb: number): Point => {
    const k = (t - ta) / (tb - ta);
    return { x: a.x + (b.x - a.x) * k, y: a.y + (b.y - a.y) * k, z: a.z + (b.z - a.z) * k };
  };
  const a1 = mel(p0, p1, 0, t1);
  const a2 = mel(p1, p2, t1, t2);
  const a3 = mel(p2, p3, t2, t3);
  const b1 = mel(a1, a2, 0, t2);
  const b2 = mel(a2, a3, t1, t3);
  return mel(b1, b2, t1, t2);
}

/** Catmull-Rom uniforme, pour les angles. */
function catmullRomNombre(a: number, b: number, c: number, d: number, u: number): number {
  const u2 = u * u;
  return (
    0.5 *
    (2 * b + (c - a) * u + (2 * a - 5 * b + 4 * c - d) * u2 + (3 * b - a - 3 * c + d) * u2 * u)
  );
}

function limiter(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/**
 * Le regard de chaque repère : celui qui est imposé, sinon devant soi, dans le sens de la
 * marche. On lève ou baisse un peu la tête en montant ou en descendant, sans plus. Les
 * lacets se suivent sans faire de tour sur eux-mêmes.
 */
function regards(reperes: readonly Repere[]): Regard[] {
  const sortie: Regard[] = [];
  reperes.forEach((r, i) => {
    if (r.regard) {
      sortie.push({ ...r.regard });
      return;
    }
    const a = reperes[i - 1]?.p ?? r.p;
    const b = reperes[i + 1]?.p ?? r.p;
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const dz = b.z - a.z;
    const h = Math.hypot(dx, dz);
    const precedent = sortie[i - 1];
    const lacet = h > 0.4 ? lacetVers(0, 0, dx, dz) : (precedent?.lacet ?? 0);
    const tangage = h > 0.4 ? Math.atan2(dy * 0.35, h) : Math.sign(dy) * 0.4;
    sortie.push({ lacet, tangage: limiter(tangage, -0.3, 0.42) });
  });
  const tour = 2 * Math.PI;
  for (let i = 1; i < sortie.length; i++) {
    const avant = sortie[i - 1];
    const ici = sortie[i];
    if (!avant || !ici) continue;
    ici.lacet += tour * Math.round((avant.lacet - ici.lacet) / tour);
  }
  return sortie;
}

/** Deux repères au même endroit ne font qu'un. */
function sansDoublons(reperes: readonly Repere[]): Repere[] {
  const sortie: Repere[] = [];
  for (const r of reperes) {
    const avant = sortie.at(-1);
    if (avant && distance(avant.p, r.p) < 0.6) {
      sortie[sortie.length - 1] = { ...r, regard: r.regard ?? avant.regard };
    } else sortie.push(r);
  }
  return sortie;
}

/** Échantillons par tronçon, pour mesurer la courbe et y répartir le temps. */
const ECHANTILLONS = 24;

/**
 * La courbe qui passe par tous les repères, parcourue à leur vitesse : entre deux
 * repères, la vitesse passe en douceur de l'une à l'autre.
 */
export function travelling(entree: readonly Repere[]): Travelling {
  const reperes = sansDoublons(entree);
  const premier = reperes[0];
  if (!premier) return { duree: 0, a: () => ({ x: 0, y: 0, z: 0, lacet: 0, tangage: 0 }) };
  const vues = regards(reperes);
  const n = reperes.length;
  const p = (i: number): Point => {
    if (i < 0) {
      const a = reperes[0]?.p ?? premier.p;
      const b = reperes[1]?.p ?? a;
      return { x: 2 * a.x - b.x, y: 2 * a.y - b.y, z: 2 * a.z - b.z };
    }
    if (i >= n) {
      const a = reperes[n - 1]?.p ?? premier.p;
      const b = reperes[n - 2]?.p ?? a;
      return { x: 2 * a.x - b.x, y: 2 * a.y - b.y, z: 2 * a.z - b.z };
    }
    return reperes[i]?.p ?? premier.p;
  };
  const angle = (i: number, cle: keyof Regard): number => {
    const j = limiter(i, 0, n - 1);
    const v = vues[j]?.[cle] ?? 0;
    if (i >= 0 && i < n) return v;
    // Au-delà des bouts, l'angle se prolonge du même pas.
    const voisin = vues[i < 0 ? 1 : n - 2]?.[cle] ?? v;
    return 2 * v - voisin;
  };
  const position = (s: number, u: number): Point =>
    catmullRom(p(s - 1), p(s), p(s + 1), p(s + 2), u);

  const troncons = n - 1;
  if (troncons === 0) {
    const vue = vues[0] ?? { lacet: 0, tangage: 0 };
    return { duree: 0, a: () => ({ ...premier.p, ...vue }) };
  }
  // La vitesse permise à chaque repère : la sienne, et pas plus que ce que la tête peut
  // suivre si le regard y tourne vite.
  const limites = reperes.map((r, i) => {
    const a = reperes[i - 1];
    const b = reperes[i + 1];
    const va = vues[i - 1];
    const vb = vues[i + 1];
    if (!a || !b || !va || !vb) return r.vitesse;
    const d = (distance(a.p, r.p) + distance(r.p, b.p)) / 2;
    const tour = Math.max(Math.abs(vb.lacet - va.lacet), Math.abs(vb.tangage - va.tangage)) / 2;
    return tour > 1e-3 ? Math.min(r.vitesse, Math.max(0.3, (ROTATION_MAX * d) / tour)) : r.vitesse;
  });
  // Les échantillons de la courbe, et la vitesse permise en chacun : entre deux repères, la
  // plus vive des deux ; sur un repère, la sienne.
  const total = troncons * ECHANTILLONS + 1;
  const pas = new Float64Array(total);
  const permise = new Float64Array(total);
  let precedent = premier.p;
  permise[0] = limites[0] ?? 1;
  for (let s = 0; s < troncons; s++) {
    const va = limites[s] ?? 1;
    const vb = limites[s + 1] ?? va;
    const debut = s * ECHANTILLONS;
    let longueur = 0;
    for (let k = 1; k <= ECHANTILLONS; k++) {
      const ici = position(s, k / ECHANTILLONS);
      pas[debut + k] = distance(precedent, ici);
      longueur += pas[debut + k] ?? 0;
      precedent = ici;
    }
    // Le regard tourne tout le long du tronçon : assez lentement pour que la tête suive.
    const ra = vues[s];
    const rb = vues[s + 1];
    const tour =
      ra && rb ? Math.max(Math.abs(rb.lacet - ra.lacet), Math.abs(rb.tangage - ra.tangage)) : 0;
    const parLeRegard = tour > 1e-3 ? Math.max(0.3, (ROTATION_MAX * longueur) / tour) : Infinity;
    for (let k = 1; k <= ECHANTILLONS; k++) {
      permise[debut + k] = Math.min(k === ECHANTILLONS ? vb : Math.max(va, vb), parLeRegard);
    }
  }
  // On accélère et l'on freine sans dépasser ACCELERATION : un passage en avant, un en arrière.
  const vitesses = Float64Array.from(permise);
  for (let i = 1; i < total; i++) {
    const v = Math.sqrt((vitesses[i - 1] ?? 0) ** 2 + 2 * ACCELERATION * (pas[i] ?? 0));
    vitesses[i] = Math.min(vitesses[i] ?? 0, v);
  }
  for (let i = total - 2; i >= 0; i--) {
    const v = Math.sqrt((vitesses[i + 1] ?? 0) ** 2 + 2 * ACCELERATION * (pas[i + 1] ?? 0));
    vitesses[i] = Math.min(vitesses[i] ?? 0, v);
  }
  const temps = new Float64Array(total);
  for (let i = 1; i < total; i++) {
    const v = Math.max(0.05, ((vitesses[i - 1] ?? 0) + (vitesses[i] ?? 0)) / 2);
    temps[i] = (temps[i - 1] ?? 0) + (pas[i] ?? 0) / v;
  }
  const duree = temps[temps.length - 1] ?? 0;

  return {
    duree,
    a(t) {
      const cible = limiter(t, 0, duree);
      // Le dernier échantillon dont le temps ne dépasse pas t.
      let bas = 0;
      let haut = temps.length - 1;
      while (haut - bas > 1) {
        const m = (bas + haut) >> 1;
        if ((temps[m] ?? 0) <= cible) bas = m;
        else haut = m;
      }
      const t0 = temps[bas] ?? 0;
      const t1 = temps[haut] ?? t0;
      const k = t1 > t0 ? (cible - t0) / (t1 - t0) : 0;
      const global = (bas + k) / ECHANTILLONS;
      const s = Math.min(troncons - 1, Math.floor(global));
      const u = limiter(global - s, 0, 1);
      const ici = position(s, u);
      return {
        ...ici,
        lacet: catmullRomNombre(
          angle(s - 1, 'lacet'),
          angle(s, 'lacet'),
          angle(s + 1, 'lacet'),
          angle(s + 2, 'lacet'),
          u,
        ),
        tangage: catmullRomNombre(
          angle(s - 1, 'tangage'),
          angle(s, 'tangage'),
          angle(s + 1, 'tangage'),
          angle(s + 2, 'tangage'),
          u,
        ),
      };
    },
  };
}

/**
 * La durée de chaque trajet de la visite, en millisecondes : jusqu'au premier souvenir
 * depuis le dehors, puis de souvenir en souvenir. Un souvenir sans place garde la durée
 * par défaut de guide.ts.
 */
export function minuter(etapes: readonly Etape[], disposition: Disposition): Etape[] {
  return etapes.map((etape, rang) => {
    const vers = disposition.expositions.get(etape.id);
    if (!vers) return etape;
    const precedente = etapes[rang - 1];
    const de = precedente ? (disposition.expositions.get(precedente.id) ?? null) : null;
    if (precedente && !de) return etape;
    const trajet = Math.round(travelling(cheminVers(de, vers)).duree * 1000);
    return { ...etape, trajet };
  });
}
