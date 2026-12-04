/**
 * Le plan de l'édifice : un palais de trois étages où l'on se promène. Ce module ne
 * connaît pas three.js : il dit où l'on peut marcher, à quelle hauteur, et où chaque
 * souvenir est exposé ; la scène dessine et déplace la caméra.
 *
 * Repère : x vers la droite, y vers le haut, z vers le visiteur qui arrive. La façade
 * est le plan z = 0, l'édifice s'enfonce vers z négatif, le parvis est devant (z > 0).
 *
 * Au rez-de-chaussée, un vestibule, puis un grand atrium ouvert jusqu'à la verrière.
 * De part et d'autre de l'atrium, une aile par étage : chaque aile est une salle du
 * musée, ses souvenirs alignés le long du mur extérieur, de 2006 (près de l'entrée) à
 * 2046 (au fond). Au fond de l'atrium, l'escalier d'honneur des images : une large volée
 * centrale jusqu'à un palier, puis une volée de chaque côté, sur arcades, jusqu'aux
 * balcons du premier ; un second escalier monte du premier au second.
 */
import type { Salle, Souvenir } from '../../core/index.ts';

/** Hauteur d'un étage : de quoi lever la tête, comme dans une galerie de palais. */
export const ETAGE = 12;
/** La hauteur des colonnes de chaque étage ; l'entablement (0,8 m) et le plancher suivent. */
export const COLONNADE = ETAGE - 1.6;
/** Hauteur des yeux au-dessus du sol. */
export const YEUX = 1.7;
/** Ce qu'un pas peut monter ou descendre d'un coup. */
export const MARCHE = 0.65;
/** Demi-largeur de l'édifice, murs compris. */
export const DEMI_LARGEUR = 30;
/** Le fond de l'édifice. */
export const Z_FOND = -88;
/** L'atrium : |x| < X_ATRIUM. Les ailes : |x| > X_AILE. */
export const X_ATRIUM = 11;
/** Les balcons bordent l'atrium, de |x| = X_BALCON à X_ATRIUM. */
export const X_BALCON = 6;
/** Le vestibule va de la façade jusqu'à Z_VESTIBULE. */
export const Z_VESTIBULE = -15;
/** Les portes, dans la façade. */
export const DEMI_PORTE = 4.5;
export const HAUTEUR_PORTE = 15;
/** Le parvis, en contrebas du portique. */
export const Y_PARVIS = -4;
export const Z_MARCHES = 8;
export const Z_PARVIS = 20;
export const Z_FIN_PARVIS = 70;
/**
 * L'allée dallée qui fait le tour de l'édifice, au niveau du parvis : le long de chaque
 * aile (x0 < |x| < x1), puis derrière le fond (z < zMur), jusqu'à zFin.
 */
export const ALLEE = {
  x0: DEMI_LARGEUR + 1.9,
  x1: DEMI_LARGEUR + 7.6,
  zMur: Z_FOND - 2.3,
  zFin: Z_FOND - 11.2,
} as const;
/** L'escalier d'honneur : la volée centrale monte vers le fond jusqu'au palier. */
export const ESCALIER_BAS = { x0: -3.5, x1: 3.5, zBas: -48, zHaut: -61 } as const;
/** Le palier, au haut de la volée centrale, d'un bord à l'autre de l'atrium (|x| < RETOURS.x1). */
export const PALIER = { y: 6, z0: -61, z1: -65 } as const;
/**
 * Les deux volées de retour, comme sur les images : de chaque bout du palier, elles
 * reviennent vers l'entrée le long de l'atrium (x0 < |x| < x1) jusqu'au premier, sous le
 * balcon, ouvert au-dessus d'elles.
 */
export const RETOURS = { x0: 6.6, x1: 10, zBas: PALIER.z0, zHaut: -46 } as const;
/** La trémie du premier au-dessus des volées de retour, de |x| = X_BALCON à x1. */
export const TREMIE_RETOUR = { x1: 10.4, z0: PALIER.z0 - 0.3, z1: RETOURS.zHaut } as const;
/**
 * Le second escalier, du premier au second : dans l'aile de droite, derrière la colonnade,
 * il revient vers l'entrée. Hors de l'atrium, il ne coupe pas la vue depuis le hall.
 */
export const ESCALIER_HAUT = { x0: 12.4, x1: 15.9, zBas: -68, zHaut: -48 } as const;
/** Sous le bas du second escalier, au premier : trop bas pour y passer. */
const SOUS_ESCALIER = { z0: -62, z1: ESCALIER_HAUT.zBas } as const;
/** Le mur du vestibule, aux étages : il ferme les ailes du côté de l'entrée. */
export const MUR_VESTIBULE = 0.6;
/** La rambarde des balcons, de |x| = X_BALCON à X_BALCON + RAMBARDE : on ne s'y tient pas. */
export const RAMBARDE = 0.5;
/** Les passerelles : où elles rejoignent les balcons, la rambarde s'ouvre. */
export const PASSERELLES = [
  { etage: 1, z0: PALIER.z1 - 3, z1: Z_FOND + 1 },
  { etage: 2, z0: -78.5, z1: -83.5 },
] as const;
/** Les colonnes entre l'atrium et les ailes, tous les six mètres. */
export const PAS_COLONNES = 6;
export const RAYON_COLONNE = 0.7;
/** Le mur où s'alignent les souvenirs, dans chaque aile. */
export const X_VITRINES = 28.4;
/** La première et la dernière place, le long d'une aile. */
const Z_PREMIERE = -21;
const Z_DERNIERE = -83;
const ECART_MIN = 7;

/**
 * Une surface où l'on marche : plate (y0), ou une rampe de y0 en z0 à y1 en z1 ; avec
 * `xa` et `xb`, la rampe va le long de x, de y0 en xa à y1 en xb.
 */
export interface Surface {
  xa?: number;
  xb?: number;
  x0: number;
  x1: number;
  z0: number;
  z1: number;
  y0: number;
  y1?: number;
  /** Ne compte que portes ouvertes. */
  porte?: boolean;
  /** Des trous dans la surface : une trémie, le dessous d'un escalier. */
  sauf?: { x0: number; x1: number; z0: number; z1: number }[];
}

function rect(x0: number, x1: number, z0: number, z1: number, y: number): Surface {
  return { x0: Math.min(x0, x1), x1: Math.max(x0, x1), z0, z1, y0: y };
}

/** Toutes les surfaces, du parvis au deuxième étage. */
export function surfaces(): Surface[] {
  const s: Surface[] = [];
  const L = DEMI_LARGEUR - 1;
  // Dehors : le parvis, l'escalier monumental (une rampe pour les pas), le portique.
  const a = ALLEE;
  s.push(rect(-a.x1, a.x1, Z_FIN_PARVIS, Z_PARVIS, Y_PARVIS));
  // L'allée qui fait le tour : le long des ailes, puis derrière le fond.
  for (const signe of [-1, 1]) s.push(rect(signe * a.x0, signe * a.x1, Z_PARVIS, a.zFin, Y_PARVIS));
  s.push(rect(-a.x1, a.x1, a.zMur, a.zFin, Y_PARVIS));
  s.push({ x0: -14, x1: 14, z0: Z_PARVIS, z1: Z_MARCHES, y0: Y_PARVIS, y1: 0 });
  s.push(rect(-24, 24, Z_MARCHES, 0.6, 0));
  // Le seuil : on ne passe que portes ouvertes.
  s.push({ ...rect(-DEMI_PORTE, DEMI_PORTE, 0.6, -1.2, 0), porte: true });
  // Le rez-de-chaussée, sauf sous la volée centrale et le palier (pleins) ; sous les
  // volées latérales, portées par des arcades, on passe.
  const e = ESCALIER_BAS;
  s.push(rect(-L, L, -1.2, e.zBas, 0));
  s.push(rect(-L, e.x0, e.zBas, Z_FOND + 1, 0));
  s.push(rect(e.x1, L, e.zBas, Z_FOND + 1, 0));
  s.push(rect(e.x0, e.x1, PALIER.z1, Z_FOND + 1, 0));
  s.push({ x0: e.x0, x1: e.x1, z0: e.zBas, z1: e.zHaut, y0: 0, y1: PALIER.y });
  s.push(rect(-RETOURS.x1, RETOURS.x1, PALIER.z0, PALIER.z1, PALIER.y));
  for (const signe of [-1, 1]) {
    s.push({
      ...rect(signe * RETOURS.x0, signe * RETOURS.x1, RETOURS.zBas, RETOURS.zHaut, PALIER.y),
      y1: ETAGE,
    });
  }
  const f = ESCALIER_HAUT;
  s.push({ x0: f.x0, x1: f.x1, z0: f.zBas, z1: f.zHaut, y0: ETAGE, y1: 2 * ETAGE });
  // À droite, au premier, on ne passe pas sous le bas du second escalier ; au second, sa
  // trémie s'ouvre dans le plancher.
  const sousEscalier = [{ x0: f.x0, x1: f.x1, ...SOUS_ESCALIER }];
  const tremie = [{ x0: f.x0, x1: f.x1, z0: f.zBas, z1: f.zHaut }];
  // Le mur du vestibule ferme les ailes : on s'arrête un pas avant lui.
  const zMur = Z_VESTIBULE - MUR_VESTIBULE - 0.3;
  for (const etage of [1, 2]) {
    const y = etage * ETAGE;
    for (const signe of [-1, 1]) {
      // L'aile et son balcon, jusqu'à la rambarde ; au premier, le balcon s'ouvre sur
      // la volée de retour qui monte dessous.
      const xr = signe * (X_BALCON + RAMBARDE);
      const t = TREMIE_RETOUR;
      const retour = rect(signe * X_BALCON, signe * t.x1, t.z0, t.z1, 0);
      const sauf =
        etage === 1 ? [retour, ...(signe > 0 ? sousEscalier : [])] : signe > 0 ? tremie : [];
      s.push({ ...rect(signe * L, xr, zMur, Z_FOND + 1, y), sauf });
    }
  }
  // Les passerelles traversent l'atrium là où la rambarde s'ouvre : au premier, au fond,
  // derrière le palier ; au second, au fond, entre deux colonnes.
  for (const p of PASSERELLES) {
    const xp = X_BALCON + RAMBARDE;
    s.push(rect(-xp, xp, p.z0, p.z1, p.etage * ETAGE));
  }
  return s;
}

const SURFACES = surfaces();

function dans(r: { x0: number; x1: number; z0: number; z1: number }, x: number, z: number) {
  const z0 = Math.min(r.z0, r.z1);
  const z1 = Math.max(r.z0, r.z1);
  return x >= r.x0 && x <= r.x1 && z >= z0 && z <= z1;
}

function dedans(s: Surface, x: number, z: number): boolean {
  return dans(s, x, z) && !(s.sauf ?? []).some((t) => dans(t, x, z));
}

function hauteur(s: Surface, x: number, z: number): number {
  if (s.y1 === undefined) return s.y0;
  if (s.xa !== undefined && s.xb !== undefined) {
    const t = Math.min(1, Math.max(0, (x - s.xa) / (s.xb - s.xa)));
    return s.y0 + (s.y1 - s.y0) * t;
  }
  if (s.z1 === s.z0) return s.y0;
  const t = Math.min(1, Math.max(0, (z - s.z0) / (s.z1 - s.z0)));
  return s.y0 + (s.y1 - s.y0) * t;
}

/**
 * La hauteur du sol sous (x, z) pour qui se tient à la hauteur y : la plus haute surface
 * qu'un pas atteint. `null` : pas de sol à portée (un vide, un mur, une porte close).
 */
export function sol(x: number, z: number, y: number, portesOuvertes: boolean): number | null {
  let meilleur: number | null = null;
  for (const s of SURFACES) {
    if (s.porte && !portesOuvertes) continue;
    if (!dedans(s, x, z)) continue;
    const h = hauteur(s, x, z);
    if (Math.abs(h - y) > MARCHE) continue;
    if (meilleur === null || h > meilleur) meilleur = h;
  }
  return meilleur;
}

/** Les colonnes qui bordent l'atrium, à chaque étage : on ne les traverse pas. */
export function colonnes(): { x: number; z: number }[] {
  const c: { x: number; z: number }[] = [];
  for (let z = Z_VESTIBULE - 3; z > Z_FOND + 2; z -= PAS_COLONNES) {
    for (const x of [-X_ATRIUM, X_ATRIUM]) c.push({ x, z });
  }
  return c;
}
const COLONNES = colonnes();

/**
 * Les cyprès des angles du parvis : sur la pelouse, au-delà de la haie, dans la file qui
 * borde le jardin. Ils ne barrent pas l'entrée des allées.
 */
export const X_CYPRES_PARVIS = DEMI_LARGEUR + 13;
export const CYPRES_PARVIS = [Z_PARVIS + 2, Z_PARVIS + 9] as const;
/** Les bancs, le long des ailes. */
export const X_BANCS_ALLEE = DEMI_LARGEUR + 8;
export const BANCS_ALLEE = [-24, -48, -72] as const;

/** Dehors, ce qu'on contourne : les bancs des allées. */
export function obstaclesDehors(): { x: number; z: number; r: number }[] {
  const o: { x: number; z: number; r: number }[] = [];
  for (const signe of [-1, 1]) {
    for (const z of BANCS_ALLEE) o.push({ x: signe * X_BANCS_ALLEE, z, r: 1.3 });
  }
  return o;
}
/** Tout ce qu'un pas contourne, dedans et dehors, avec son rayon. */
const CONTOURNES = [
  ...COLONNES.map((c) => ({ ...c, r: RAYON_COLONNE + 0.35 })),
  ...obstaclesDehors(),
];

export interface Position {
  x: number;
  y: number;
  z: number;
}

/**
 * Un pas de `depuis` vers (x, z). Les pieds suivent le sol ; contre un mur, on glisse
 * le long ; contre une colonne, un cyprès ou un banc, on le contourne.
 */
export function marcher(depuis: Position, x: number, z: number, portesOuvertes: boolean): Position {
  // Un pas, pas un saut : au-delà d'un mètre, on se rapproche seulement.
  const d = Math.hypot(x - depuis.x, z - depuis.z);
  const k = d > 1 ? 1 / d : 1;
  let cx = depuis.x + (x - depuis.x) * k;
  let cz = depuis.z + (z - depuis.z) * k;
  for (const c of CONTOURNES) {
    const dx = cx - c.x;
    const dz = cz - c.z;
    const d = Math.hypot(dx, dz);
    const r = c.r;
    if (d < r && d > 1e-6) {
      cx = c.x + (dx / d) * r;
      cz = c.z + (dz / d) * r;
    }
  }
  for (const [px, pz] of [
    [cx, cz],
    [cx, depuis.z],
    [depuis.x, cz],
  ] as const) {
    const y = sol(px, pz, depuis.y, portesOuvertes);
    if (y !== null) return { x: px, y, z: pz };
  }
  return { ...depuis };
}

export interface Exposition {
  /** Où flotte le centre du trait. */
  x: number;
  y: number;
  z: number;
  /** Le lacet de la caméra qui regarde le trait de face. */
  lacet: number;
  /** Où se tenir pour le regarder. */
  regard: Position;
  etage: number;
}

export interface Aile {
  salle: string;
  etage: number;
  /** −1 : à gauche en entrant ; 1 : à droite. */
  cote: -1 | 1;
  /** Où se tenir en arrivant dans la salle, et vers où regarder. */
  arrivee: Position;
  lacet: number;
  /** La profondeur (z) de chaque année, le long de l'aile. */
  z(annee: number): number;
}

/** Le lacet qui regarde depuis (x, z) vers (vx, vz) : 0 regarde vers −z. */
export function lacetVers(x: number, z: number, vx: number, vz: number): number {
  return Math.atan2(-(vx - x), -(vz - z));
}

function zAnnee(annee: number): number {
  const t = (Math.min(2046, Math.max(2006, annee)) - 2006) / 40;
  return Z_PREMIERE + (Z_DERNIERE - Z_PREMIERE) * t;
}

/** Écarte des profondeurs triées (décroissantes) pour que deux vitrines ne se touchent pas. */
export function espacer(zs: readonly number[]): number[] {
  const n = zs.length;
  const pas = n > 1 ? Math.min(ECART_MIN, (Z_PREMIERE - Z_DERNIERE) / (n - 1)) : ECART_MIN;
  const r = zs.map((z, i) =>
    Math.max(Z_DERNIERE + (n - 1 - i) * pas, Math.min(Z_PREMIERE - i * pas, z)),
  );
  for (let i = 1; i < n; i++) r[i] = Math.min(r[i] ?? 0, (r[i - 1] ?? 0) - pas);
  return r;
}

export interface Disposition {
  ailes: Aile[];
  expositions: Map<string, Exposition>;
}

/** Les six salles, deux par étage ; les souvenirs de chacune dans l'ordre du temps. */
export function disposer(souvenirs: readonly Souvenir[], salles: readonly Salle[]): Disposition {
  const expositions = new Map<string, Exposition>();
  const ailes = salles.map((salle, rang): Aile => {
    const etage = Math.min(2, Math.floor(rang / 2));
    const cote: -1 | 1 = rang % 2 === 0 ? -1 : 1;
    const y = etage * ETAGE;
    const arrivee = { x: cote * 14, y, z: Z_VESTIBULE - 3 };
    const aile: Aile = {
      salle: salle.id,
      etage,
      cote,
      arrivee,
      lacet: lacetVers(arrivee.x, arrivee.z, cote * X_VITRINES, -42),
      z: zAnnee,
    };
    const siens = souvenirs
      .filter((s) => s.salle === salle.id)
      .sort((a, b) => a.annee - b.annee || a.id.localeCompare(b.id));
    const zs = espacer(siens.map((s) => zAnnee(s.annee)));
    siens.forEach((s, i) => {
      const z = zs[i] ?? Z_PREMIERE;
      const x = cote * X_VITRINES;
      const regard = { x: cote * (X_VITRINES - 5.2), y, z };
      expositions.set(s.id, {
        x,
        y: y + 2.6,
        z,
        lacet: lacetVers(regard.x, regard.z, x, z),
        regard,
        etage,
      });
    });
    return aile;
  });
  return { ailes, expositions };
}

/** Dehors, au milieu du parvis, face aux portes. */
export const DEPART_DEHORS: Position = { x: 0, y: Y_PARVIS, z: 62 };
/** Juste passé les portes, dans le vestibule. */
export const DEPART_DEDANS: Position = { x: 0, y: 0, z: -6 };
