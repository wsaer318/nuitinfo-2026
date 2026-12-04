/**
 * L'édifice : un palais de marbre et d'or, à trois étages, où l'on se promène à la
 * première personne. Le plan (où l'on marche, où sont les souvenirs) vient de plan.ts ;
 * ce module dessine et déplace la caméra. Il remplit le même contrat que l'ancienne
 * scène (`Scene`) : la page, la visite guidée et le geste « raviver » n'y voient rien.
 *
 * Optimisé d'abord : tout le bâtiment est fusionné, une géométrie par matière (une
 * dizaine d'appels de dessin) ; les colonnes et les balustres sont des instances ; pas de
 * post-traitement ni d'ombre ; la définition est plafonnée par niveau ; à mouvement
 * réduit, on ne redessine que ce qui change.
 *
 * Chargé à la demande (`import('./edifice.ts')`) : three.js n'entre pas dans le lot initial.
 */
import {
  ACESFilmicToneMapping,
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  Float32BufferAttribute,
  FogExp2,
  Group,
  HemisphereLight,
  IcosahedronGeometry,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  Path,
  PCFShadowMap,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene as SceneThree,
  ShaderChunk,
  ShaderMaterial,
  Shape,
  ShapeGeometry,
  SphereGeometry,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { natureDe } from '../../core/index.ts';
import { hacher } from './disposition.ts';
import { APPUI_INTERROMPU, type NiveauScene } from './niveau.ts';
import {
  BANCS_ALLEE,
  COLONNADE,
  CYPRES_PARVIS,
  DEMI_LARGEUR,
  DEMI_PORTE,
  DEPART_DEDANS,
  DEPART_DEHORS,
  disposer,
  ESCALIER_BAS,
  ESCALIER_HAUT,
  ETAGE,
  HAUTEUR_PORTE,
  lacetVers,
  MUR_VESTIBULE,
  marcher,
  PALIER,
  PASSERELLES,
  type Position,
  colonnes as placesColonnes,
  RETOURS,
  sol,
  TREMIE_RETOUR,
  X_ATRIUM,
  X_BALCON,
  X_BANCS_ALLEE,
  X_CYPRES_PARVIS,
  X_VITRINES,
  Y_PARVIS,
  YEUX,
  Z_FIN_PARVIS,
  Z_FOND,
  Z_MARCHES,
  Z_PARVIS,
  Z_VESTIBULE,
} from './plan.ts';
import type { Guidage, OptionsScene, Scene } from './scene.ts';
import {
  cheminFin,
  cheminLecture,
  cheminVers,
  type Oeil,
  type Travelling,
  travelling,
} from './travelling.ts';

/** Les souvenirs : or ambré pour les archives, azur pour les rapportés, violet en s'effaçant. */
// Sur le fond bleu nuit des cadres, des teintes claires, qui brillent.
const OR_TRAIT = new Color('#ffbe45');
const AZUR = new Color('#62c0ff');
const REMANENCE = new Color('#a98cf2');
/** L'aura des traits : quatre faces suffisent à un halo flou. */
const AURA_RADIAUX = 4;
const HAUT = 3 * ETAGE;
/** La hauteur des colonnes du portique. */
const HP = HAUT - 9;
/** Le pas au clavier (m/s) : un musée de quatre-vingt-dix mètres se traverse en vingt secondes. */
const VITESSE = 5.5;
/** Le tour de tête aux flèches ← et → (rad/s) : un demi-tour en moins de deux secondes. */
const ROTATION = 1.9;
/** Jusqu'où mène un clic sur le sol, en mètres. */
const PORTEE_CLIC = 70;
/** Sur le parvis, la tête levée : le fronton entre dans le cadre. */
const TANGAGE_DEHORS = 0.2;

interface Reglages {
  ratio: number;
  pixels: number;
  segments: number;
  radiaux: number;
  aura: boolean;
  decor: boolean;
}
const REGLAGES: Record<NiveauScene, Reglages> = {
  grand: { ratio: 1.5, pixels: 2.4e6, segments: 110, radiaux: 6, aura: true, decor: true },
  fluide: { ratio: 1, pixels: 1.3e6, segments: 80, radiaux: 5, aura: true, decor: true },
  diorama: { ratio: 0.8, pixels: 0.6e6, segments: 60, radiaux: 4, aura: false, decor: false },
};

// ---------- Les textures, peintes à la volée ----------

function toile(l: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const t = document.createElement('canvas');
  t.width = l;
  t.height = h;
  return [t, t.getContext('2d')];
}

function texture(t: HTMLCanvasElement): CanvasTexture {
  const tex = new CanvasTexture(t);
  tex.colorSpace = SRGBColorSpace;
  tex.wrapS = RepeatWrapping;
  tex.wrapT = RepeatWrapping;
  tex.anisotropy = 8;
  return tex;
}

/** Une suite de nombres tirés d'une graine : les peintures sont les mêmes à chaque visite. */
function alea(graine: string): () => number {
  let i = 0;
  return () => hacher(`${graine}/${i++}`);
}

/**
 * Une toile mesurée en mètres : (0, 0) en bas à gauche, y vers le haut, `k` pixels par
 * mètre. Le bas de la toile est le bas du mur (ou le début du motif), comme dans `plaquer`.
 */
function toileMetres(
  lm: number,
  hm: number,
  k: number,
): [HTMLCanvasElement, CanvasRenderingContext2D | null] {
  const [t, ctx] = toile(Math.round(lm * k), Math.round(hm * k));
  ctx?.setTransform(t.width / lm, 0, 0, -t.height / hm, 0, t.height);
  return [t, ctx];
}

function pave(
  ctx: CanvasRenderingContext2D,
  teinte: string,
  x: number,
  y: number,
  l: number,
  h: number,
) {
  ctx.fillStyle = teinte;
  ctx.fillRect(x, y, l, h);
}

/** Des veines de marbre, en mètres, dans le rectangle donné. */
function veines(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  l: number,
  h: number,
  graine: string,
  n: number,
  teinte: string,
  epaisseur: number,
) {
  const r = alea(graine);
  ctx.save();
  ctx.beginPath();
  ctx.rect(x0, y0, l, h);
  ctx.clip();
  ctx.strokeStyle = teinte;
  ctx.lineCap = 'round';
  const pas = Math.max(l, h) / 60;
  for (let k = 0; k < n; k++) {
    let x = x0 + r() * l;
    let y = y0 + r() * h;
    let a = r() * Math.PI * 2;
    ctx.globalAlpha = 0.12 + r() * 0.3;
    ctx.lineWidth = epaisseur * (0.3 + r());
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let p = 0; p < 40; p++) {
      a += (r() - 0.5) * 0.8;
      x += Math.cos(a) * pas;
      y += Math.sin(a) * pas;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** Un rinceau discret : une tige qui ondule, une volute à chaque crête. */
function rinceau(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  amplitude: number,
  periode: number,
  teinte: string,
  epaisseur: number,
) {
  ctx.strokeStyle = teinte;
  ctx.lineWidth = epaisseur;
  ctx.lineCap = 'round';
  ctx.beginPath();
  for (let x = x0; x <= x1 + 1e-6; x += periode / 24) {
    const yy = y + amplitude * Math.sin(((x - x0) / periode) * Math.PI * 2);
    if (x === x0) ctx.moveTo(x, yy);
    else ctx.lineTo(x, yy);
  }
  ctx.stroke();
  for (let x = x0 + periode / 4; x < x1; x += periode / 2) {
    const haut = Math.round((x - x0 - periode / 4) / (periode / 2)) % 2 === 0;
    const s = haut ? 1 : -1;
    ctx.beginPath();
    ctx.arc(
      x + periode * 0.12,
      y + s * amplitude * 0.35,
      amplitude * 0.55,
      0,
      Math.PI * 1.6 * s,
      s < 0,
    );
    ctx.stroke();
  }
}

// La palette : le marbre crème, l'or, et quelques couleurs franches. Jamais de gris.
const MARBRE_CREME = '#f3ebdb';
const SOUBASSEMENT = '#e0cdaa';
const FOND_CAISSON = '#faf5ea';
const IVOIRE = '#efe3c8';
const CREME = '#f4ead4';
const OCRE = '#c39a5c';
const LAPIS = '#33308c';
// L'éclairage des images : un soleil doré franc, une lumière d'ambiance retenue, un rendu
// photographique (ACES) qui garde le contraste entre flaques de soleil et ombres chaudes.
const EXPO = 1.4;
const AMBI = 0.6;
const AMBI_ENV = 0.18;
const FORCE_SOLEIL = 3.8;
const CRAMOISI = '#8c1b26';
/** Sur les toiles, la teinte des parties dorées. */
const DORURE = '#d9a640';

/** Marbre blanc chaud, uni : marches, socles, statues, balustres. */
function texteMarbre(k: number): CanvasTexture {
  const [t, ctx] = toileMetres(4, 4, k);
  if (ctx) {
    pave(ctx, '#f6eddb', 0, 0, 4, 4);
    veines(ctx, 0, 0, 4, 4, 'marbre/or', 14, '#c8a574', 0.02);
  }
  return texture(t);
}

/**
 * Le pavement poli des images : cinq mètres de côté, de grandes dalles de marbre crème,
 * chacune d'un ton à peine différent, veinées, aux joints fins.
 */
function texteDallage(k: number): CanvasTexture {
  const [t, ctx] = toileMetres(5, 5, k);
  if (ctx) {
    const r = alea('dallage');
    const tons = ['#f6eedf', '#f3e9d6', '#f8f1e4', '#f1e5cf'];
    for (let i = 0; i < 4; i++)
      for (let j = 0; j < 4; j++) {
        pave(ctx, tons[Math.floor(r() * tons.length)] ?? '#f6eedf', i * 1.25, j * 1.25, 1.25, 1.25);
        veines(ctx, i * 1.25, j * 1.25, 1.25, 1.25, `dalle/${i}/${j}`, 3, '#dcc8a6', 0.008);
      }
    ctx.strokeStyle = '#d9c7a6';
    ctx.lineWidth = 0.012;
    for (let i = 0; i <= 4; i++) {
      ctx.beginPath();
      ctx.moveTo(i * 1.25, 0);
      ctx.lineTo(i * 1.25, 5);
      ctx.moveTo(0, i * 1.25);
      ctx.lineTo(5, i * 1.25);
      ctx.stroke();
    }
  }
  return texture(t);
}

/**
 * L'appareil des murs du dehors : des assises de soixante-quinze centimètres, des blocs
 * d'un mètre et demi décalés d'une assise à l'autre, en marbre crème aux joints fins.
 */
function texteAppareil(k: number): CanvasTexture {
  const [t, ctx] = toileMetres(6, 6, k);
  if (ctx) {
    const r = alea('appareil');
    const tons = ['#f5ecdc', '#f2e8d5', '#f7f0e3', '#efe4cf'];
    for (let j = 0; j < 8; j++) {
      const decale = j % 2 ? 0.75 : 0;
      for (let i = -1; i < 4; i++) {
        const x = i * 1.5 + decale;
        pave(ctx, tons[Math.floor(r() * tons.length)] ?? '#f5ecdc', x, j * 0.75, 1.5, 0.75);
        veines(ctx, x, j * 0.75, 1.5, 0.75, `appareil/${i}/${j}`, 2, '#e2d3b6', 0.008);
        pave(ctx, '#dccbab', x, j * 0.75, 0.015, 0.75);
      }
      pave(ctx, '#dccbab', 0, j * 0.75, 6, 0.015);
    }
  }
  return texture(t);
}

/** Une toile peinte, mesurée en mètres, qui recevra le grain du plâtre. */
interface Peinture {
  couleur: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
}

function peinture(lm: number, hm: number, k: number): Peinture | null {
  const [couleur, ctx] = toileMetres(lm, hm, k);
  return ctx ? { couleur, ctx } : null;
}

function dorer(p: Peinture, x: number, y: number, l: number, h: number) {
  pave(p.ctx, DORURE, x, y, l, h);
}

function filetDore(p: Peinture, x: number, y: number, l: number, h: number, e: number) {
  p.ctx.strokeStyle = DORURE;
  p.ctx.lineWidth = e;
  p.ctx.strokeRect(x, y, l, h);
}

/**
 * Un pan de mur, six mètres de large et un étage de haut, tout de marbre crème : un
 * soubassement plus brun, un grand panneau veiné cerné d'un filet d'or, une frise ivoire à
 * rinceau discret, une corniche. Les pilastres, eux, sont de vrais volumes. Le grain du
 * plâtre s'y ajoute au chargement.
 */
function texteParoi(k: number): Peinture | null {
  const H = ETAGE;
  const p = peinture(6, H, k);
  if (!p) return null;
  const { ctx } = p;
  pave(ctx, SOUBASSEMENT, 0, 0, 6, 1.1);
  veines(ctx, 0, 0, 6, 1.1, 'paroi/socle', 8, '#d8b48a', 0.012);
  dorer(p, 0, 1.1, 6, 0.06);
  pave(ctx, MARBRE_CREME, 0, 1.16, 6, 7.84);
  veines(ctx, 0, 1.16, 6, 7.84, 'paroi/creme', 10, '#dcc49a', 0.014);
  // Un panneau par travée, à peine plus clair, cerné d'un filet d'or.
  pave(ctx, '#f8f2e6', 0.9, 1.7, 4.2, 6.6);
  veines(ctx, 0.9, 1.7, 4.2, 6.6, 'paroi/panneau', 6, '#e4d2b0', 0.012);
  filetDore(p, 0.9, 1.7, 4.2, 6.6, 0.04);
  dorer(p, 0, 9.0, 6, 0.1);
  pave(ctx, IVOIRE, 0, 9.1, 6, 1.3);
  rinceau(ctx, 0, 6, 9.75, 0.3, 1.5, OCRE, 0.035);
  dorer(p, 0, 10.4, 6, 0.1);
  pave(ctx, CREME, 0, 10.5, 6, H - 10.5);
  dorer(p, 0, H - 0.08, 6, 0.08);
  // L'occlusion, peinte : la lumière du ciel atteint moins le pied du mur et l'angle sous
  // le plafond (posé à 66 cm sous le haut de la toile).
  const pied = ctx.createLinearGradient(0, 0, 0, 0.7);
  pied.addColorStop(0, 'rgba(60, 36, 12, 0.32)');
  pied.addColorStop(1, 'rgba(60, 36, 12, 0)');
  ctx.fillStyle = pied;
  ctx.fillRect(0, 0, 6, 0.7);
  const angle = ctx.createLinearGradient(0, H - 1.5, 0, H - 0.66);
  angle.addColorStop(0, 'rgba(60, 36, 12, 0)');
  angle.addColorStop(1, 'rgba(60, 36, 12, 0.22)');
  ctx.fillStyle = angle;
  ctx.fillRect(0, H - 1.5, 6, 0.84);
  return p;
}

/**
 * Un caisson de plafond, six mètres de côté : des poutres dorées, deux ressauts crème, un
 * fond clair et une rosace d'or au centre. Le grain du plâtre s'y ajoute aussi.
 */
function textePlafond(k: number): Peinture | null {
  const p = peinture(6, 6, k);
  if (!p) return null;
  const { ctx } = p;
  // Comme sur les voûtes des images : du blanc chaud, l'or seulement en filets.
  pave(ctx, '#efe5d2', 0, 0, 6, 6);
  filetDore(p, 0.3, 0.3, 5.4, 5.4, 0.05);
  pave(ctx, '#e6d9c0', 0.4, 0.4, 5.2, 5.2);
  pave(ctx, IVOIRE, 0.6, 0.6, 4.8, 4.8);
  pave(ctx, FOND_CAISSON, 0.8, 0.8, 4.4, 4.4);
  filetDore(p, 0.95, 0.95, 4.1, 4.1, 0.03);
  // La rosace : des pétales crème autour d'un cœur, à peine plus sombres que le fond.
  ctx.fillStyle = '#e3d2ae';
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    ctx.beginPath();
    ctx.ellipse(3 + Math.cos(a) * 0.32, 3 + Math.sin(a) * 0.32, 0.26, 0.09, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.beginPath();
  ctx.arc(3, 3, 0.16, 0, Math.PI * 2);
  ctx.fill();
  return p;
}

/** La frise de l'entablement, quatre mètres sur 0,8 : ivoire, rinceau ocre, filets d'or. */
function texteFrise(k: number): Peinture | null {
  const p = peinture(4, 0.8, k);
  if (!p) return null;
  pave(p.ctx, IVOIRE, 0, 0, 4, 0.8);
  dorer(p, 0, 0, 4, 0.1);
  dorer(p, 0, 0.7, 4, 0.1);
  rinceau(p.ctx, 0, 4, 0.4, 0.15, 1, OCRE, 0.025);
  return p;
}

/**
 * Le grain du plâtre, pris d'une photographie : seule sa lumière compte, ramenée autour
 * de 1, pour que la peinture garde ses couleurs. `metres` : ce que couvre l'image.
 */
function grainer(
  toileCible: HTMLCanvasElement,
  lm: number,
  image: HTMLImageElement,
  metres: number,
) {
  const ctx = toileCible.getContext('2d');
  if (!ctx) return;
  const l = toileCible.width;
  const h = toileCible.height;
  const [, gctx] = toile(l, h);
  if (!gctx) return;
  const cote = (l / lm) * metres;
  for (let x = 0; x < l; x += cote)
    for (let y = 0; y < h; y += cote) gctx.drawImage(image, x, y, cote, cote);
  const fond = ctx.getImageData(0, 0, l, h);
  const grain = gctx.getImageData(0, 0, l, h).data;
  let somme = 0;
  for (let i = 0; i < grain.length; i += 16) somme += grain[i + 1] ?? 0;
  const moyenne = Math.max(1, somme / (grain.length / 16));
  const d = fond.data;
  for (let i = 0; i < d.length; i += 4) {
    const f = Math.min(1.12, Math.max(0.8, 1 + (((grain[i + 1] ?? 0) - moyenne) / moyenne) * 0.55));
    d[i] = Math.min(255, (d[i] ?? 0) * f);
    d[i + 1] = Math.min(255, (d[i + 1] ?? 0) * f);
    d[i + 2] = Math.min(255, (d[i + 2] ?? 0) * f);
  }
  ctx.putImageData(fond, 0, 0);
}

/** La verrière : des vitres claires dans un réseau d'or. */
function texteVerriere(): CanvasTexture {
  const [t, ctx] = toile(128, 128);
  if (ctx) {
    ctx.fillStyle = '#fff8e6';
    ctx.fillRect(0, 0, 128, 128);
    ctx.strokeStyle = '#c79a45';
    ctx.lineWidth = 6;
    ctx.strokeRect(0, 0, 128, 128);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, 0);
    ctx.lineTo(64, 128);
    ctx.moveTo(0, 64);
    ctx.lineTo(128, 64);
    ctx.stroke();
  }
  return texture(t);
}

/** Une inscription : lettres d'or sur un fond (ou transparent). */
function texteInscription(
  texte: string,
  fond: string | null,
  encre: string,
): { tex: CanvasTexture; rapport: number } {
  const h = 128;
  const [mesure] = toile(1, 1);
  const c0 = mesure.getContext('2d');
  const police = '600 78px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
  let l = 1024;
  if (c0) {
    c0.font = police;
    l = Math.ceil(c0.measureText(texte).width + texte.length * 14 + 120);
  }
  const [t, ctx] = toile(l, h);
  if (ctx) {
    if (fond) {
      ctx.fillStyle = fond;
      ctx.fillRect(0, 0, l, h);
      ctx.strokeStyle = encre;
      ctx.lineWidth = 6;
      ctx.strokeRect(8, 8, l - 16, h - 16);
    }
    ctx.font = police;
    ctx.fillStyle = encre;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    if ('letterSpacing' in ctx) ctx.letterSpacing = '14px';
    ctx.fillText(texte, l / 2, h * 0.54);
  }
  const tex = texture(t);
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  return { tex, rapport: l / h };
}

/**
 * Le fond d'un tableau : une toile bleu nuit, plus claire au milieu, sous la lampe ; en
 * bas, « Je me souviens… » en italique d'or, comme sur les images.
 */
function texteFondCadre(): CanvasTexture {
  const [t, ctx] = toile(512, 484);
  if (ctx) {
    const g = ctx.createRadialGradient(256, 150, 20, 256, 220, 380);
    g.addColorStop(0, '#26315a');
    g.addColorStop(1, '#10162c');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 484);
    ctx.font = 'italic 34px "Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
    ctx.fillStyle = '#e8bf62';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('Je me souviens…', 256, 446);
  }
  const tex = texture(t);
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  return tex;
}

/** Une tenture : un long velours bleu ou rouge, à hampe d'or et pointes bordées d'or. */
function texteTenture(teinte: string): CanvasTexture {
  const [t, ctx] = toile(128, 512);
  if (ctx) {
    // Un velours uni, plus sombre sur les bords, une hampe d'or en haut, et en bas trois
    // pointes bordées d'or, comme sur les images.
    const fond = ctx.createLinearGradient(0, 0, 128, 0);
    fond.addColorStop(0, '#000000');
    fond.addColorStop(0.18, teinte);
    fond.addColorStop(0.5, teinte);
    fond.addColorStop(0.82, teinte);
    fond.addColorStop(1, '#000000');
    const pointes = (marge: number) => {
      ctx.beginPath();
      ctx.moveTo(marge, 0);
      ctx.lineTo(128 - marge, 0);
      ctx.lineTo(128 - marge, 452 - marge);
      for (let k = 0; k < 3; k++) {
        const x0 = 128 - marge - ((128 - 2 * marge) * k) / 3;
        const x1 = 128 - marge - ((128 - 2 * marge) * (k + 1)) / 3;
        ctx.lineTo((x0 + x1) / 2, 506 - marge * 1.6);
        ctx.lineTo(x1, 452 - marge);
      }
      ctx.closePath();
      ctx.fill();
    };
    ctx.clearRect(0, 0, 128, 512);
    ctx.fillStyle = '#e0ad48';
    pointes(0);
    ctx.globalAlpha = 0.92;
    ctx.fillStyle = teinte;
    pointes(7);
    ctx.globalAlpha = 0.35;
    ctx.fillStyle = fond;
    pointes(7);
    ctx.globalAlpha = 1;
    ctx.fillStyle = '#e0ad48';
    ctx.fillRect(0, 0, 128, 12);
  }
  const tex = texture(t);
  tex.wrapS = ClampToEdgeWrapping;
  tex.wrapT = ClampToEdgeWrapping;
  return tex;
}

// ---------- Le ciel : une coupole de jour, peinte dans le shader ----------

const SOMMET_CIEL = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_CIEL = /* glsl */ `
  uniform vec3 soleil;
  varying vec3 vDir;
  float h2(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
  float bruit(vec2 p) {
    vec2 i = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return mix(mix(h2(i), h2(i + vec2(1, 0)), f.x), mix(h2(i + vec2(0, 1)), h2(i + vec2(1, 1)), f.x), f.y);
  }
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    // Un ciel clair d'après-midi, comme sur les images : bleu franc en haut, pâle et à
    // peine doré à l'horizon.
    vec3 zenith = vec3(0.36, 0.58, 0.88);
    vec3 horizon = vec3(0.86, 0.88, 0.86);
    vec3 c = mix(horizon, zenith, smoothstep(0.0, 0.4, h));
    float s = max(dot(d, soleil), 0.0);
    float angle = atan(d.z, d.x);
    float rayons = 0.5 + 0.5 * sin(angle * 31.0 + sin(angle * 5.0) * 2.0);
    c += vec3(1.0, 0.9, 0.65) * (pow(s, 12.0) * 0.35 + pow(s, 200.0) * 1.2 + rayons * pow(s, 5.0) * 0.18);
    if (h < 0.02) {
      // La mer de nuages, sous le parvis.
      vec2 p = d.xz / max(-h + 0.03, 0.03) * 0.6;
      float n = bruit(p) * 0.6 + bruit(p * 2.3) * 0.3 + bruit(p * 5.1) * 0.1;
      vec3 nuage = mix(vec3(0.97, 0.84, 0.66), vec3(1.0, 0.99, 0.96), smoothstep(0.3, 0.8, n));
      c = mix(c, nuage, smoothstep(0.02, -0.04, h));
    }
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

// ---------- Les pièces de géométrie ----------

/** Une colonne cannelée : fût et base d'un côté, chapiteau doré de l'autre. */
function colonne(hauteur: number, r: number, cote: number): [BufferGeometry, BufferGeometry] {
  const hChap = r * 1.5;
  const hBase = r * 0.75;
  const hFut = hauteur - hBase - hChap;
  const plinthe = new BoxGeometry(2.5 * r, 0.45 * r, 2.5 * r).translate(0, 0.225 * r, 0);
  const tore = new TorusGeometry(r * 1.02, r * 0.17, 6, cote)
    .rotateX(Math.PI / 2)
    .translate(0, 0.6 * r, 0);
  const fut = new CylinderGeometry(r * 0.86, r, hFut, cote, 1, true).translate(
    0,
    hBase + hFut / 2,
    0,
  );
  const pos = fut.attributes.position;
  if (pos) {
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const k = 0.5 + 0.5 * Math.cos(Math.atan2(z, x) * 20);
      pos.setX(i, x * (1 - 0.07 * k * k));
      pos.setZ(i, z * (1 - 0.07 * k * k));
    }
    fut.computeVertexNormals();
  }
  const corbeille = new CylinderGeometry(r * 1.35, r * 0.88, hChap * 0.62, cote).translate(
    0,
    hauteur - hChap * 0.69,
    0,
  );
  const abaque = new BoxGeometry(2.85 * r, hChap * 0.38, 2.85 * r).translate(
    0,
    hauteur - hChap * 0.19,
    0,
  );
  // Le chapiteau corinthien des images, en raccourci : une couronne de feuilles d'acanthe
  // autour de la corbeille, et une volute à chaque angle sous l'abaque. Pas en diorama.
  const ornements: BufferGeometry[] = [];
  if (cote >= 16) {
    for (let k = 0; k < 8; k++) {
      const a = (k / 8) * Math.PI * 2 + Math.PI / 8;
      ornements.push(
        new SphereGeometry(1, 4, 3)
          .scale(0.3 * r, hChap * 0.34, 0.14 * r)
          .rotateX(0.35)
          .translate(0, 0, r * 1.02)
          .rotateY(a)
          .translate(0, hauteur - hChap * 0.62, 0),
      );
    }
    for (let k = 0; k < 4; k++) {
      const a = (k / 4) * Math.PI * 2 + Math.PI / 4;
      ornements.push(
        new TorusGeometry(0.24 * r, 0.08 * r, 4, 8)
          .translate(0, 0, r * 1.45)
          .rotateY(a)
          .translate(0, hauteur - hChap * 0.42, 0),
      );
    }
  }
  return [fusionner([plinthe, tore, fut]), fusionner([corbeille, abaque, ...ornements])];
}

/** Fusionne des géométries, indexées ou non, et libère les morceaux. */
function fusionner(morceaux: BufferGeometry[]): BufferGeometry {
  const plats = morceaux.map((g) => (g.index ? g.toNonIndexed() : g));
  const g = mergeGeometries(plats);
  for (const m of [...morceaux, ...plats]) if (m !== g) m.dispose();
  if (!g) throw new Error('géométrie impossible à fusionner');
  return g;
}

/**
 * Des coordonnées de texture prises du monde, face par face : un mur de quarante mètres
 * garde des dalles et des panneaux à leur taille.
 */
function plaquer(g: BufferGeometry, su: number, sv: number): void {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const uv = g.attributes.uv;
  if (!p || !n || !uv) return;
  for (let i = 0; i < p.count; i++) {
    const ax = Math.abs(n.getX(i));
    const ay = Math.abs(n.getY(i));
    const az = Math.abs(n.getZ(i));
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    if (ay >= ax && ay >= az) uv.setXY(i, x / su, z / sv);
    else if (ax >= az) uv.setXY(i, z / su, y / sv);
    else uv.setXY(i, x / su, y / sv);
  }
  uv.needsUpdate = true;
}

/** Une amphore, une statue drapée : des profils tournés. */
function profil(points: [number, number][], cote: number): BufferGeometry {
  const g = new CylinderGeometry(1, 1, 1, cote, points.length - 1, true);
  const p = g.attributes.position;
  if (p) {
    for (let i = 0; i < p.count; i++) {
      // Les anneaux de CylinderGeometry vont du haut (y = 0,5) au bas (y = −0,5).
      const rang = Math.round((0.5 - p.getY(i)) * (points.length - 1));
      const [r, y] = points[points.length - 1 - rang] ?? [0, 0];
      const a = Math.atan2(p.getZ(i), p.getX(i));
      p.setXYZ(i, Math.cos(a) * r, y, Math.sin(a) * r);
    }
  }
  g.computeVertexNormals();
  return g;
}

interface Trace {
  id: string;
  salle: string;
  groupe: Group;
  tube: Mesh<TubeGeometry, MeshBasicMaterial>;
  aura: Mesh<TubeGeometry, MeshBasicMaterial> | null;
  segments: number;
  radiaux: number;
  base: Color;
  couleur: Color;
  centre: Vector3;
  part: number;
  partReelle: number;
  phase: number;
  survol: number;
  frisson: number;
  regard: Position;
  lacet: number;
}

interface Vol {
  de: Position;
  vers: Position;
  lacetDe: number;
  lacetVers: number;
  tangageDe: number;
  tangageVers: number;
  debut: number;
  duree: number;
}

export function creerScene(o: OptionsScene): Scene {
  const { hote, niveau, elements, rappels } = o;
  const reduit = o.mouvementReduit;
  const r = REGLAGES[niveau];
  const renderer = new WebGLRenderer({
    antialias: niveau !== 'diorama',
    powerPreference: 'high-performance',
  });
  const toileGl = renderer.domElement;
  const ecoute = new AbortController();
  const { signal } = ecoute;
  const jetables: { dispose(): void }[] = [];
  const garder = <T extends { dispose(): void }>(x: T): T => {
    jetables.push(x);
    return x;
  };
  let detruite = false;
  let raf = 0;

  function liberer(): void {
    if (detruite) return;
    detruite = true;
    cancelAnimationFrame(raf);
    ecoute.abort();
    for (const j of jetables) j.dispose();
    renderer.dispose();
    renderer.forceContextLoss();
    toileGl.remove();
    elements.bulle?.style.setProperty('opacity', '0');
    document.documentElement.style.removeProperty('--pose');
    const w = window as unknown as { __scene3d?: { renderer?: unknown } };
    if (w.__scene3d?.renderer === renderer) delete w.__scene3d;
  }

  try {
    return monter();
  } catch (erreur) {
    liberer();
    throw erreur;
  }

  function monter(): Scene {
    let l = Math.max(1, hote.clientWidth || window.innerWidth);
    let h = Math.max(1, hote.clientHeight || window.innerHeight);
    toileGl.className = 'scene__toile';
    toileGl.setAttribute('aria-hidden', 'true');
    toileGl.tabIndex = -1;
    hote.appendChild(toileGl);

    const scene = new SceneThree();
    scene.fog = new FogExp2(0xe9e3d6, 0.0035);
    // Le plan proche à 30 cm : trois fois plus de précision au loin, et l'on ne colle
    // jamais son nez à un cartel.
    const camera = new PerspectiveCamera(62, l / h, 0.3, 500);
    camera.rotation.order = 'YXZ';

    // ---------- La lumière et les matières ----------

    // Le rendu réaliste : des matières physiques, les reflets d'un environnement calculé
    // ici même (aucun fichier), une exposition neutre qui garde les couleurs. Le diorama,
    // pour les petites machines, garde des matières simples, sans reflets.
    const physique = niveau !== 'diorama';
    renderer.toneMapping = physique ? ACESFilmicToneMapping : NeutralToneMapping;
    renderer.toneMappingExposure = physique ? EXPO : 1;
    if (physique) {
      const pmrem = new PMREMGenerator(renderer);
      const piece = new RoomEnvironment();
      scene.environment = garder(pmrem.fromScene(piece, 0.04).texture);
      scene.environmentIntensity = AMBI_ENV;
      piece.dispose();
      pmrem.dispose();
    }
    // Le sol renvoie une lumière dorée, pas grise : les plafonds et les murs restent chauds.
    // Avec les ombres, l'intérieur ne reçoit le soleil que par les fenêtres et la verrière :
    // le ciel l'éclaire d'autant plus.
    // Le sol de marbre renvoie une lumière claire : le dessous des volées et des balcons
    // reste crème, comme sur les images, au lieu de virer au brun.
    const ciel = new HemisphereLight('#ffc282', '#d2ab78', physique ? AMBI : 1.0);
    // Un soleil d'après-midi, bas, devant et à gauche : il dore la façade et entre en
    // flaques par les fenêtres de gauche, comme sur les images.
    const VERS_SOLEIL = new Vector3(-55, 55, 55);
    const soleil = new DirectionalLight('#ffc67c', physique ? FORCE_SOLEIL : 0.85);
    soleil.position.copy(VERS_SOLEIL).add(new Vector3(0, 10, -20));
    soleil.target.position.set(0, 10, -20);
    scene.add(ciel, soleil, soleil.target);
    // Les ombres du soleil, calculées une seule fois : rien de ce qui les porte ne bouge.
    const ombres = physique;
    if (ombres) {
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = PCFShadowMap;
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = true;
      soleil.castShadow = true;
      const cote = niveau === 'grand' ? 4096 : 2048;
      soleil.shadow.mapSize.set(cote, cote);
      const c = soleil.shadow.camera;
      c.left = -75;
      c.right = 75;
      c.top = 75;
      c.bottom = -75;
      c.near = 20;
      c.far = 260;
      c.updateProjectionMatrix();
      soleil.shadow.bias = -0.0004;
      soleil.shadow.normalBias = 0.06;
    }

    const voute = new Mesh(
      garder(new SphereGeometry(400, 32, 16)),
      garder(
        new ShaderMaterial({
          uniforms: { soleil: { value: VERS_SOLEIL.clone().normalize() } },
          vertexShader: SOMMET_CIEL,
          fragmentShader: FRAGMENT_CIEL,
          side: BackSide,
          depthWrite: false,
          fog: false,
          toneMapped: false,
        }),
      ),
    );
    voute.renderOrder = -1;
    scene.add(voute);

    interface Reglage {
      couleur: string;
      map?: Texture | null;
      relief?: Texture | null;
      rugueux?: Texture | null;
      metal?: Texture | null;
      rugosite: number;
      metallique: number;
      /** En diorama, la lueur propre qui empêche l'ombre de tirer au gris. */
      lueur?: string;
      /**
       * Une surface mate (plâtre, pierre) : sans reflet à montrer, elle garde la matière
       * simple, bien moins coûteuse sur ces grandes surfaces.
       */
      mate?: boolean;
    }
    const matiere = (o: Reglage): MeshStandardMaterial | MeshLambertMaterial =>
      garder(
        physique && !o.mate
          ? new MeshStandardMaterial({
              color: o.couleur,
              map: o.map ?? null,
              normalMap: o.relief ?? null,
              roughnessMap: o.rugueux ?? null,
              metalnessMap: o.metal ?? null,
              roughness: o.rugosite,
              metalness: o.metallique,
            })
          : new MeshLambertMaterial({
              color: o.couleur,
              map: o.map ?? null,
              normalMap: physique ? (o.relief ?? null) : null,
              emissive: o.map ? '#ffffff' : (o.lueur ?? '#000000'),
              emissiveMap: o.map ?? null,
              emissiveIntensity: o.map ? (physique ? 0.05 : 0.16) : 1,
            }),
      );

    // Les photographies (Poly Haven, CC0), servies par le site : public/textures/.
    const chargeur = new TextureLoader();
    const chargements: Promise<unknown>[] = [];
    const photo = (nom: string, couleur: boolean): Texture => {
      let fini: (v?: unknown) => void = () => {};
      chargements.push(new Promise((r) => (fini = r)));
      const t = chargeur.load(`${import.meta.env.BASE_URL}textures/${nom}`, fini, undefined, fini);
      if (couleur) t.colorSpace = SRGBColorSpace;
      t.wrapS = RepeatWrapping;
      t.wrapT = RepeatWrapping;
      t.anisotropy = 8;
      return garder(t);
    };
    const photographie = (nom: string): Promise<HTMLImageElement | null> =>
      new Promise((r) => {
        const i = new Image();
        i.onload = () => r(i);
        i.onerror = () => r(null);
        i.src = `${import.meta.env.BASE_URL}textures/${nom}`;
      });

    /** Une toile peinte, et le grain du plâtre quand il arrive. */
    const peinte = (p: Peinture | null, lm: number, rugosite: number) => {
      if (!p) return matiere({ couleur: CREME, rugosite, metallique: 0 });
      const tex = garder(texture(p.couleur));
      chargements.push(
        photographie('white_plaster_02_diff_1k.jpg').then((i) => {
          if (!i || detruite) return;
          grainer(p.couleur, lm, i, 2.5);
          tex.needsUpdate = true;
        }),
      );
      return matiere({ couleur: '#ffffff', map: tex, rugosite, metallique: 0, mate: true });
    };

    const kp = niveau === 'diorama' ? 0.5 : 1;
    const marbre = matiere({
      couleur: '#ffffff',
      map: garder(texteMarbre(128 * kp)),
      rugosite: 0.32,
      metallique: 0,
    });
    // Le pavement et la façade : un appareil de dalles de marbre, photographié.
    // Les trois photographies servent à toutes les matières de marbre : chargées une fois.
    const marbrePhoto = photo('marble_01_diff_1k.jpg', true);
    const marbreRelief = physique ? photo('marble_01_nor_gl_1k.jpg', false) : null;
    const marbreRugueux = physique ? photo('marble_01_rough_1k.jpg', false) : null;
    const dalles = (rugosite: number, teinte: string, mate: boolean) =>
      matiere({
        mate,
        couleur: teinte,
        map: marbrePhoto,
        relief: marbreRelief,
        rugueux: marbreRugueux,
        rugosite,
        metallique: 0,
      });
    // Un pavement poli : le ciel et les murs clairs s'y reflètent.
    const dallage = matiere({
      couleur: '#ffffff',
      map: garder(texteDallage(160 * kp)),
      rugosite: 0.16,
      metallique: 0,
    });
    // Le pavement du rez-de-chaussée, plus poli : il reflète la salle elle-même, saisie une
    // fois au chargement par une sonde (voir `preparer`). Le reflet est projeté sur la
    // boîte de la salle, pour que colonnes et fenêtres y restent à leur place quand on marche.
    const SONDE = new Vector3(0, 3, -40);
    const dallageMiroir = physique ? garder(dallage.clone()) : dallage;
    if (dallageMiroir instanceof MeshStandardMaterial && dallageMiroir !== dallage) {
      dallageMiroir.roughness = 0.1;
      dallageMiroir.envMapIntensity = 0.85;
      dallageMiroir.onBeforeCompile = (sh) => {
        sh.uniforms.boiteMin = { value: new Vector3(-DEMI_LARGEUR, -0.2, Z_FOND) };
        sh.uniforms.boiteMax = { value: new Vector3(DEMI_LARGEUR, ETAGE - 0.66, 0) };
        sh.uniforms.sondePos = { value: SONDE };
        sh.vertexShader = `varying vec3 vPosMonde;\n${sh.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\nvPosMonde = (modelMatrix * vec4(transformed, 1.0)).xyz;',
        )}`;
        sh.fragmentShader = `varying vec3 vPosMonde;\nuniform vec3 boiteMin;\nuniform vec3 boiteMax;\nuniform vec3 sondePos;\n${sh.fragmentShader.replace(
          '#include <envmap_physical_pars_fragment>',
          ShaderChunk.envmap_physical_pars_fragment.replace(
            'reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );',
            `reflectVec = transformDirectionByInverseViewMatrix( reflectVec, viewMatrix );
			{
				vec3 rMax = ( boiteMax - vPosMonde ) / reflectVec;
				vec3 rMin = ( boiteMin - vPosMonde ) / reflectVec;
				vec3 rLoin = max( rMax, rMin );
				float t = min( min( rLoin.x, rLoin.y ), rLoin.z );
				reflectVec = vPosMonde + reflectVec * t - sondePos;
			}`,
          ),
        )}`;
      };
    }
    // Les murs du dehors et les pilastres : un appareil de pierre crème, peint.
    const pierre = matiere({
      couleur: '#ffffff',
      map: garder(texteAppareil(96 * kp)),
      rugosite: 0.9,
      metallique: 0,
      mate: true,
    });
    // Les bandes incrustées du pavement : le même marbre, teinté de rouge brun.
    const incrustation = dalles(0.36, '#b4583c', false);
    const paroi = peinte(texteParoi(96 * kp), 6, 0.85);
    const plafond = peinte(textePlafond(128 * kp), 6, 0.8);
    // Les plafonds passent devant le dessous des dalles, quelle que soit la distance.
    plafond.polygonOffset = true;
    plafond.polygonOffsetFactor = -1;
    plafond.polygonOffsetUnits = -2;
    // Les voûtes : la même toile, déroulée sur la courbe ; rien à décaler, elles sont seules.
    const berceauPeint = garder(plafond.clone());
    berceauPeint.polygonOffset = false;
    const frise = peinte(texteFrise(128 * kp), 4, 0.7);
    const or = matiere({ couleur: '#e3a93f', rugosite: 0.3, metallique: 1, lueur: '#6a440c' });
    const bronze = matiere({ couleur: '#4b3220', rugosite: 0.55, metallique: 1, lueur: '#1a0f06' });
    const terre = matiere({ couleur: '#94442c', rugosite: 0.7, metallique: 0, lueur: '#2e1006' });
    /** Les contremarches des escaliers : le marbre, à l'ombre de la marche du dessus. */
    const contremarche = matiere({
      couleur: '#c4ab84',
      rugosite: 0.6,
      metallique: 0,
      mate: true,
    });
    /** Le nez des marches : un marbre clair et lisse, qui dessine chaque marche d'un trait. */
    const nez = matiere({ couleur: '#fbf3e3', rugosite: 0.35, metallique: 0 });
    /** Le vitrage des fenêtres feintes, dehors : sombre, il renvoie le ciel. */
    const vitreFeinte = matiere({
      couleur: '#7a8c9e',
      rugosite: 0.08,
      metallique: 0.85,
      lueur: '#121a24',
    });
    const pelouse = matiere({
      couleur: '#62803e',
      rugosite: 1,
      metallique: 0,
      lueur: '#1e2a0c',
      mate: true,
    });
    const verriere = garder(
      new MeshBasicMaterial({ map: garder(texteVerriere()), fog: false, toneMapped: false }),
    );

    // Chaque matière reçoit ses morceaux ; à la fin, un seul maillage par matière.
    const lots = new Map<Material, BufferGeometry[]>();
    const echelles = new Map<Material, [number, number]>([
      [marbre, [4, 4]],
      [dallage, [5, 5]],
      [dallageMiroir, [5, 5]],
      [pierre, [6, 6]],
      [incrustation, [5, 5]],
      [paroi, [6, ETAGE]],
      [plafond, [6, 6]],
      [frise, [4, 0.8]],
      [verriere, [3, 3]],
    ]);
    const ajouter = (m: Material, g: BufferGeometry) => {
      const liste = lots.get(m) ?? [];
      liste.push(g);
      lots.set(m, liste);
    };
    const boite = (
      m: Material,
      x0: number,
      x1: number,
      y0: number,
      y1: number,
      z0: number,
      z1: number,
    ) =>
      ajouter(
        m,
        new BoxGeometry(Math.abs(x1 - x0), Math.abs(y1 - y0), Math.abs(z1 - z0)).translate(
          (x0 + x1) / 2,
          (y0 + y1) / 2,
          (z0 + z1) / 2,
        ),
      );
    /** Un panneau plat, face à la direction donnée. */
    const panneau = (
      m: Material,
      face: 'x+' | 'x-' | 'z+' | 'z-' | 'y+' | 'y-',
      a0: number,
      a1: number,
      b0: number,
      b1: number,
      c: number,
    ) => {
      const g = new PlaneGeometry(Math.abs(a1 - a0), Math.abs(b1 - b0));
      const ma = (a0 + a1) / 2;
      const mb = (b0 + b1) / 2;
      if (face === 'x+') g.rotateY(Math.PI / 2).translate(c, mb, ma);
      else if (face === 'x-') g.rotateY(-Math.PI / 2).translate(c, mb, ma);
      else if (face === 'z+') g.translate(ma, mb, c);
      else if (face === 'z-') g.rotateY(Math.PI).translate(ma, mb, c);
      else if (face === 'y+') g.rotateX(-Math.PI / 2).translate(ma, c, mb);
      else g.rotateX(Math.PI / 2).translate(ma, c, mb);
      ajouter(m, g);
    };

    const L = DEMI_LARGEUR;
    // ---------- Dehors : le parvis, l'escalier, le portique, la façade ----------

    // Le parvis : le même pavement qu'à l'intérieur, cerclé de marbre.
    boite(marbre, -L - 6, L + 6, Y_PARVIS - 3, Y_PARVIS - 0.1, Z_FIN_PARVIS, Z_PARVIS);
    panneau(dallage, 'y+', -L - 6, L + 6, Z_PARVIS, Z_FIN_PARVIS, Y_PARVIS);
    const marches = 12;
    for (let k = 0; k < marches; k++) {
      const z0 = Z_PARVIS - ((Z_PARVIS - Z_MARCHES) * k) / marches;
      boite(
        marbre,
        -15,
        15,
        Y_PARVIS - 3,
        Y_PARVIS + ((k + 1) * -Y_PARVIS) / marches,
        z0,
        Z_MARCHES - 0.01,
      );
    }
    boite(marbre, -25, 25, Y_PARVIS - 3, 0, Z_MARCHES, 0);
    for (const x of [-20, 20])
      boite(marbre, x - 2.5, x + 2.5, Y_PARVIS - 3, 1, Z_PARVIS, Z_MARCHES);
    // ---------- Les murs, percés de grandes fenêtres cintrées ----------

    const balustresFacade: Vector3[] = [];

    const E = 1;
    const disposition = disposer(o.souvenirs, o.salles);
    /** Une fenêtre : son milieu le long du mur, son appui, sa largeur, sa hauteur droite. */
    interface Baie {
      a: number;
      y0: number;
      l: number;
      h: number;
    }
    /**
     * Le contour d'un mur, `a` le long du mur et `y` en hauteur, troué de ses fenêtres ;
     * `m` retourne le sens de `a`. Avec `porte`, la grande porte cintrée s'y découpe.
     */
    const contour = (
      a0: number,
      a1: number,
      y0: number,
      y1: number,
      baies: readonly Baie[],
      m: number,
      porte = false,
    ) => {
      const f = new Shape();
      const u0 = Math.min(m * a0, m * a1);
      const u1 = Math.max(m * a0, m * a1);
      f.moveTo(u0, y0);
      if (porte) {
        f.lineTo(-DEMI_PORTE, y0);
        f.lineTo(-DEMI_PORTE, HAUTEUR_PORTE);
        f.absarc(0, HAUTEUR_PORTE, DEMI_PORTE, Math.PI, 0, true);
        f.lineTo(DEMI_PORTE, y0);
      }
      f.lineTo(u1, y0);
      f.lineTo(u1, y1);
      f.lineTo(u0, y1);
      f.closePath();
      for (const b of baies) {
        const c = m * b.a;
        const r = b.l / 2;
        const t = new Path();
        t.moveTo(c - r, b.y0);
        t.lineTo(c + r, b.y0);
        t.lineTo(c + r, b.y0 + b.h);
        t.absarc(c, b.y0 + b.h, r, 0, Math.PI, false);
        t.closePath();
        f.holes.push(t);
      }
      return f;
    };
    /** Où tombe un point d'un mur : `a` le long, `d` dans l'épaisseur (0 dedans, E dehors). */
    type Repere = (a: number, d: number) => [number, number];
    const morceau = (
      m: Material,
      rep: Repere,
      a0: number,
      a1: number,
      y0: number,
      y1: number,
      d0: number,
      d1: number,
    ) => {
      const [x0, z0] = rep(a0, d0);
      const [x1, z1] = rep(a1, d1);
      boite(m, x0, x1, y0, y1, z0, z1);
    };
    /** Les meneaux, l'appui, le chambranle et l'archivolte d'une fenêtre. */
    const fenetre = (rep: Repere, lateral: boolean, b: Baie, meneaux = true) => {
      const r = b.l / 2;
      const ys = b.y0 + b.h;
      const e = 0.08;
      if (meneaux) {
        for (const k of [-1, 0, 1]) {
          const a = b.a + (k * b.l) / 4;
          const haut = ys + r * Math.sqrt(1 - (k * k) / 4) - 0.05;
          morceau(marbre, rep, a - e / 2, a + e / 2, b.y0, haut, E * 0.45, E * 0.55);
        }
        for (const yy of [b.y0 + b.h / 2, ys])
          morceau(marbre, rep, b.a - r, b.a + r, yy - e / 2, yy + e / 2, E * 0.45, E * 0.55);
        morceau(marbre, rep, b.a - r - 0.3, b.a + r + 0.3, b.y0 - 0.18, b.y0, -0.3, 0);
      }
      morceau(marbre, rep, b.a - r - 0.3, b.a + r + 0.3, b.y0 - 0.18, b.y0, E, E + 0.25);
      for (const [d0, d1] of meneaux
        ? ([
            [E, E + 0.12],
            [-0.14, -0.02],
          ] as const)
        : ([[E, E + 0.12]] as const)) {
        for (const sg of [-1, 1])
          morceau(marbre, rep, b.a + sg * (r + 0.02), b.a + sg * (r + 0.28), b.y0, ys, d0, d1);
        const [x, z] = rep(b.a, (d0 + d1) / 2);
        const g = new TorusGeometry(r + 0.15, 0.13, 4, 14, Math.PI);
        if (lateral) g.rotateY(Math.PI / 2);
        ajouter(marbre, g.translate(x, ys, z));
      }
      // La clé de l'arc, dehors : un claveau saillant au sommet de l'archivolte.
      morceau(marbre, rep, b.a - 0.2, b.a + 0.2, ys + r - 0.05, ys + r + 0.5, E, E + 0.2);
    };
    const extruder = (f: Shape) =>
      new ExtrudeGeometry(f, { depth: E, bevelEnabled: false, curveSegments: 12 });

    // Les murs des ailes : une fenêtre dans chaque travée qu'aucun tableau n'occupe, et
    // une par étage sur le vestibule.
    const baiesLaterales = (s: number): Baie[] => {
      const baies: Baie[] = [];
      for (let etage = 0; etage < 3; etage++) {
        const y = etage * ETAGE;
        baies.push({ a: -7.5, y0: y + 1.4, l: 3.2, h: 4.8 });
        for (let z = -27; z > Z_FOND + 3; z -= 6) {
          const pris = [...disposition.expositions.values()].some(
            (e) => e.etage === etage && Math.sign(e.x) === s && Math.abs(e.z - z) < 3.7,
          );
          if (!pris) baies.push({ a: z, y0: y + 1.4, l: 3.2, h: 4.8 });
        }
      }
      return baies;
    };
    for (const s of [-1, 1]) {
      const baies = baiesLaterales(s);
      ajouter(
        pierre,
        extruder(contour(0, Z_FOND, -0.5, HAUT, baies, s))
          .rotateY((-s * Math.PI) / 2)
          .translate(s * (L + E), 0, 0),
      );
      ajouter(
        paroi,
        new ShapeGeometry(contour(0, Z_FOND, 0, HAUT, baies, s), 12)
          .rotateY((-s * Math.PI) / 2)
          .translate(s * (L - 0.05), 0, 0),
      );
      const rep: Repere = (a, d) => [s * (L + d), a];
      for (const b of baies) fenetre(rep, true, b);
      // Dehors, la même cadence sur toute l'aile, comme sur l'image : là où un tableau
      // occupe la travée, une fenêtre feinte (un vitrage sombre posé sur la pierre, avec
      // ses meneaux et son chambranle) ; entre deux travées, un pilastre à chapiteau d'or.
      for (let etage = 0; etage < 3; etage++) {
        const y = etage * ETAGE;
        const feintes = [-14, -20.5];
        for (let z = -27; z > Z_FOND + 3; z -= 6)
          if (!baies.some((b) => b.y0 === y + 1.4 && b.a === z)) feintes.push(z);
        for (const a of feintes) {
          const b: Baie = { a, y0: y + 1.4, l: 3.2, h: 4.8 };
          const r = b.l / 2;
          const vitre = new Shape();
          vitre.moveTo(-s * a - r, b.y0);
          vitre.lineTo(-s * a + r, b.y0);
          vitre.lineTo(-s * a + r, b.y0 + b.h);
          vitre.absarc(-s * a, b.y0 + b.h, r, 0, Math.PI, false);
          vitre.closePath();
          ajouter(
            vitreFeinte,
            new ShapeGeometry(vitre, 8)
              .rotateY((s * Math.PI) / 2)
              .translate(s * (L + E + 0.02), 0, 0),
          );
          fenetre(rep, true, b, false);
          const e = 0.08;
          for (const k of [-1, 0, 1]) {
            const am = a + (k * b.l) / 4;
            const haut = b.y0 + b.h + r * Math.sqrt(1 - (k * k) / 4) - 0.05;
            morceau(marbre, rep, am - e / 2, am + e / 2, b.y0, haut, E, E + 0.07);
          }
          for (const yy of [b.y0 + b.h / 2, b.y0 + b.h])
            morceau(marbre, rep, a - r, a + r, yy - e / 2, yy + e / 2, E, E + 0.07);
        }
        const pilastre = (z: number) => {
          morceau(marbre, rep, z - 0.45, z + 0.45, y + 0.25, y + 0.6, E, E + 0.33);
          morceau(pierre, rep, z - 0.35, z + 0.35, y + 0.6, y + 10.1, E, E + 0.25);
          morceau(or, rep, z - 0.45, z + 0.45, y + 10.1, y + 10.5, E, E + 0.35);
        };
        for (const z of [-10.75, -17.25, -23.75]) pilastre(z);
        for (let z = -30; z > Z_FOND + 3; z -= 6) pilastre(z);
      }
    }

    // Les rais de lumière, comme sur les images : depuis chaque fenêtre au soleil (le mur
    // de gauche, et la façade au rez-de-chaussée), un volume translucide qui descend vers
    // le sol dans la direction du soleil, plus vif près de la vitre. Un seul maillage, en
    // mélange additif : il ne cache rien et ne coûte presque rien.
    if (physique) {
      const d = VERS_SOLEIL.clone().normalize().negate();
      const sommets: number[] = [];
      const coords: number[] = [];
      const rai = (coins: Vector3[], sol: number) => {
        const bas = coins.map((c) => c.clone().addScaledVector(d, (c.y - sol) / -d.y));
        for (let i = 0; i < 4; i++) {
          const a = coins[i] ?? new Vector3();
          const b = coins[(i + 1) % 4] ?? new Vector3();
          const fa = bas[i] ?? new Vector3();
          const fb = bas[(i + 1) % 4] ?? new Vector3();
          for (const [p, v] of [
            [a, 0],
            [b, 0],
            [fb, 1],
            [a, 0],
            [fb, 1],
            [fa, 1],
          ] as const) {
            sommets.push(p.x, p.y, p.z);
            coords.push(0.5, 1 - v);
          }
        }
      };
      for (const b of baiesLaterales(-1)) {
        const etage = Math.floor(b.y0 / ETAGE);
        // Au vestibule, les étages donnent sur le vide : seul le rez-de-chaussée a son sol.
        if (b.a > Z_VESTIBULE && etage > 0) continue;
        const r = b.l / 2;
        const yh = b.y0 + b.h + r * 0.6;
        rai(
          [
            new Vector3(-L, b.y0, b.a - r),
            new Vector3(-L, b.y0, b.a + r),
            new Vector3(-L, yh, b.a + r),
            new Vector3(-L, yh, b.a - r),
          ],
          etage * ETAGE,
        );
      }
      for (const x of [9.75, 18, 26.5])
        for (const s of [-1, 1]) {
          const a = s * x;
          rai(
            [
              new Vector3(a - 1.5, 1.6, 0),
              new Vector3(a + 1.5, 1.6, 0),
              new Vector3(a + 1.5, 7.5, 0),
              new Vector3(a - 1.5, 7.5, 0),
            ],
            0,
          );
        }
      const g = new BufferGeometry();
      g.setAttribute('position', new Float32BufferAttribute(sommets, 3));
      g.setAttribute('uv', new Float32BufferAttribute(coords, 2));
      const [t, ctx] = toile(4, 64);
      if (ctx) {
        const deg = ctx.createLinearGradient(0, 0, 0, 64);
        deg.addColorStop(0, '#ffe2a6');
        deg.addColorStop(0.55, '#7a5a2a');
        deg.addColorStop(1, '#000000');
        ctx.fillStyle = deg;
        ctx.fillRect(0, 0, 4, 64);
      }
      const tex = garder(texture(t));
      tex.wrapS = ClampToEdgeWrapping;
      tex.wrapT = ClampToEdgeWrapping;
      const rais = new Mesh(
        garder(g),
        garder(
          new MeshBasicMaterial({
            map: tex,
            transparent: true,
            opacity: 0.1,
            blending: AdditiveBlending,
            depthWrite: false,
            side: DoubleSide,
            fog: false,
          }),
        ),
      );
      rais.renderOrder = 2;
      scene.add(rais);
    }
    // Le mur du fond : au bout de l'atrium, une fenêtre par étage et la grande lunette du
    // dernier ; au fond des salles, une fenêtre par étage.
    {
      const baies: Baie[] = [
        { a: 0, y0: 1.2, l: 4, h: 6.5 },
        { a: 0, y0: ETAGE + 1.4, l: 3.4, h: 5 },
        { a: 0, y0: 2 * ETAGE + 1.6, l: 10, h: 3.4 },
      ];
      for (let etage = 0; etage < 3; etage++)
        for (const s of [-1, 1])
          baies.push({ a: s * 22.5, y0: etage * ETAGE + 1.4, l: 3.2, h: 4.8 });
      ajouter(
        pierre,
        extruder(contour(-L - E, L + E, -0.5, HAUT, baies, 1)).translate(0, 0, Z_FOND - E),
      );
      ajouter(
        paroi,
        new ShapeGeometry(contour(-L, L, 0, HAUT, baies, 1), 12).translate(0, 0, Z_FOND + 0.05),
      );
      const rep: Repere = (a, d) => [a, Z_FOND - d];
      for (const b of baies) fenetre(rep, false, b);
    }
    // La façade, comme sur les images : la porte cintrée au milieu, trois rangs de fenêtres
    // à balcons, des pilastres à chapiteau d'or, un bandeau à chaque étage, et aux deux angles
    // un pavillon en saillie, percé des mêmes fenêtres.
    {
      const P0 = 22;
      const P1 = L + E;
      const PV = 1.2;
      const baies: Baie[] = [];
      for (let etage = 0; etage < 3; etage++) {
        const xs = etage < 2 ? [9.75, 18, 26.5] : [18, 26.5];
        for (const x of xs)
          for (const s of [-1, 1])
            baies.push({ a: s * x, y0: etage * ETAGE + 1.6, l: 3, h: etage < 2 ? 5 : 4 });
      }
      ajouter(pierre, extruder(contour(-L - E, L + E, -0.5, HAUT, baies, 1, true)));
      ajouter(
        paroi,
        new ShapeGeometry(contour(-L, L, 0, HAUT, baies, -1, true), 12)
          .rotateY(Math.PI)
          .translate(0, 0, -0.05),
      );
      const rep: Repere = (a, d) => [a, d];
      for (const b of baies) fenetre(rep, false, b);
      const auPavillon = (a: number) => Math.abs(a) > P0;
      const repPavillon: Repere = (a, d) => [a, d + PV];
      for (const s of [-1, 1]) {
        const siennes = baies.filter((b) => Math.sign(b.a) === s && auPavillon(b.a));
        ajouter(
          pierre,
          new ExtrudeGeometry(contour(s * P0, s * P1, -0.5, HAUT - 0.2, siennes, 1), {
            depth: PV,
            bevelEnabled: false,
            curveSegments: 12,
          }).translate(0, 0, E),
        );
        for (const b of siennes) fenetre(repPavillon, false, b, false);
        // Sa corniche, sa frise, son attique et son socle, en avant de ceux du corps.
        boite(marbre, s * (P0 - 0.3), s * (P1 + 0.4), HAUT - 0.2, HAUT + 0.6, E, E + PV + 0.4);
        boite(frise, s * P0, s * P1, HAUT - 1.6, HAUT - 0.8, E, E + PV + 0.2);
        boite(marbre, s * P0, s * (P1 + 0.2), HAUT + 0.6, HAUT + 1.6, E, E + PV + 0.2);
        boite(marbre, s * (P0 - 0.1), s * (P1 + 0.1), -0.5, 0.6, E, E + PV + 0.15);
      }
      // Les bandeaux d'étage : sur la façade, le pavillon, les côtés et le fond.
      for (const y of [ETAGE, 2 * ETAGE]) {
        for (const s of [-1, 1]) {
          boite(marbre, s * 5.9, s * P0, y - 0.25, y + 0.25, E, E + 0.3);
          boite(marbre, s * P0, s * (P1 + 0.1), y - 0.25, y + 0.25, E + PV, E + PV + 0.3);
          boite(marbre, s * (L + E), s * (L + E + 0.3), y - 0.25, y + 0.25, 0, Z_FOND - E);
        }
        boite(marbre, -L - E, L + E, y - 0.25, y + 0.25, Z_FOND - E - 0.3, Z_FOND - E);
      }
      // Les pilastres de la façade, à chaque étage : entre les fenêtres et aux angles des
      // pavillons ; fût de pierre, base de marbre, chapiteau d'or.
      const pilastreDehors = (a: number, zf: number, y: number) => {
        boite(marbre, a - 0.45, a + 0.45, y + 0.25, y + 0.6, zf, zf + 0.33);
        boite(pierre, a - 0.35, a + 0.35, y + 0.6, y + 10.1, zf, zf + 0.25);
        boite(or, a - 0.45, a + 0.45, y + 10.1, y + 10.5, zf, zf + 0.35);
      };
      for (let etage = 0; etage < 3; etage++)
        for (const s of [-1, 1]) {
          const y = etage * ETAGE;
          pilastreDehors(s * 14, E, y);
          pilastreDehors(s * (P0 + 0.5), E + PV, y);
          pilastreDehors(s * (P1 - 0.5), E + PV, y);
        }
      // Les balcons sous les fenêtres des étages : une dalle, des balustres, une main courante.
      if (r.decor)
        for (const b of baies) {
          if (b.y0 < ETAGE) continue;
          const rb = b.l / 2;
          const zf = auPavillon(b.a) ? E + PV : E;
          boite(marbre, b.a - rb - 0.4, b.a + rb + 0.4, b.y0 - 0.6, b.y0 - 0.35, zf, zf + 0.85);
          for (let k = -3; k <= 3; k++)
            balustresFacade.push(new Vector3(b.a + k * 0.5, b.y0 - 0.35, zf + 0.68));
          boite(
            marbre,
            b.a - rb - 0.4,
            b.a + rb + 0.4,
            b.y0 + 0.65,
            b.y0 + 0.8,
            zf + 0.55,
            zf + 0.85,
          );
          for (const sg of [-1, 1])
            boite(
              marbre,
              b.a + sg * (rb + 0.25),
              b.a + sg * (rb + 0.4),
              b.y0 - 0.35,
              b.y0 + 0.8,
              zf,
              zf + 0.85,
            );
        }
      // L'imposte au-dessus des battants : des rayons d'or dans le demi-cercle.
      for (let k = 1; k < 6; k++) {
        const a = (k / 6) * Math.PI;
        const g = new BoxGeometry(DEMI_PORTE, 0.1, 0.1)
          .translate(DEMI_PORTE / 2, 0, 0)
          .rotateZ(a)
          .translate(0, HAUTEUR_PORTE, E / 2);
        ajouter(or, g);
      }
      ajouter(
        or,
        new TorusGeometry(DEMI_PORTE * 0.45, 0.06, 4, 16, Math.PI).translate(
          0,
          HAUTEUR_PORTE,
          E / 2,
        ),
      );
      ajouter(
        marbre,
        new TorusGeometry(DEMI_PORTE + 0.3, 0.3, 4, 24, Math.PI).translate(
          0,
          HAUTEUR_PORTE,
          E + 0.1,
        ),
      );
    }
    /**
     * Une couronne autour des murs, du dehors jusqu'à leur face intérieure : jamais une
     * plaque pleine, qui cacherait les plafonds et la verrière.
     */
    const couronne = (m: Material, y0: number, y1: number, debord: number) => {
      const xo = L + E + debord;
      const zo0 = E + debord;
      const zo1 = Z_FOND - E - debord;
      boite(m, -xo, -L, y0, y1, zo0, zo1);
      boite(m, L, xo, y0, y1, zo0, zo1);
      boite(m, -L, L, y0, y1, zo0, 0);
      boite(m, -L, L, y0, y1, Z_FOND, zo1);
    };
    couronne(marbre, HAUT - 0.2, HAUT + 0.6, 0.4);
    // Sous la corniche, tout autour, une frise ivoire à rinceaux.
    // Calée sur la toile (0,8 m) : la frise commence et finit sur un motif entier.
    couronne(frise, HAUT - 1.6, HAUT - 0.8, 0.2);
    // L'attique : une couronne elle aussi, pour que le soleil passe par la verrière.
    couronne(marbre, HAUT + 0.6, HAUT + 1.6, 0.2);
    // Le toit plat au-dessus du vestibule et des balcons du dernier étage ; au-dessus de
    // l'atrium, la verrière laisse entrer le ciel ; au-dessus des salles, les voûtes.
    const zMurV = Z_VESTIBULE - MUR_VESTIBULE;
    boite(marbre, -L, L, HAUT, HAUT + 0.6, 0, zMurV);
    for (const s of [-1, 1])
      boite(marbre, s * X_BALCON, s * (X_ATRIUM + 0.95), HAUT, HAUT + 0.6, zMurV, Z_FOND);
    panneau(verriere, 'y-', -X_BALCON, X_BALCON, Z_VESTIBULE, Z_FOND, HAUT + 0.3);

    // ---------- Les voûtes en berceau des salles du dernier étage ----------

    // Comme dans la galerie des images : un berceau surbaissé, du chapiteau de la colonnade
    // au mur, rythmé d'arcs doubleaux tous les six mètres, fermé au fond par une lunette.
    {
      const demi = (L - X_ATRIUM - 0.95) / 2;
      const fleche = 4;
      const R = (demi * demi + fleche * fleche) / (2 * fleche);
      const alpha = Math.asin(demi / R);
      const yc = HAUT + fleche - R;
      const longueur = zMurV - Z_FOND;
      const zm = (zMurV + Z_FOND) / 2;
      const arc = 2 * alpha * R;
      /** Retourne les faces d'une géométrie indexée : on la voit alors de l'intérieur. */
      const retourner = (g: BufferGeometry) => {
        const index = g.index;
        if (index)
          for (let i = 0; i < index.count; i += 3) {
            const a = index.getX(i + 1);
            index.setX(i + 1, index.getX(i + 2));
            index.setX(i + 2, a);
          }
        const n = g.attributes.normal;
        if (n) for (let i = 0; i < n.count; i++) n.setXYZ(i, -n.getX(i), -n.getY(i), -n.getZ(i));
        return g;
      };
      const berceau = (rayon: number) =>
        new CylinderGeometry(
          rayon,
          rayon,
          longueur,
          28,
          1,
          true,
          Math.PI - alpha,
          2 * alpha,
        ).rotateX(Math.PI / 2);
      for (const s of [-1, 1]) {
        const xc = s * (X_ATRIUM + 0.95 + demi);
        // L'attique au-dessus de l'entablement : la voûte y prend appui.
        boite(
          marbre,
          s * (X_ATRIUM - 0.95),
          s * (X_ATRIUM + 0.95),
          2 * ETAGE + ETAGE - 0.6,
          HAUT,
          zMurV,
          Z_FOND,
        );
        const dedans = retourner(berceau(R));
        const uv = dedans.attributes.uv;
        if (uv)
          for (let i = 0; i < uv.count; i++)
            uv.setXY(i, (uv.getX(i) * arc) / 6, (uv.getY(i) * longueur) / 6);
        ajouter(berceauPeint, dedans.translate(xc, yc, zm));
        ajouter(marbre, berceau(R + 0.35).translate(xc, yc, zm));
        for (let z = zMurV - 3; z > Z_FOND + 1; z -= 6)
          ajouter(
            marbre,
            new TorusGeometry(R - 0.12, 0.22, 4, 28, 2 * alpha)
              .rotateZ(Math.PI / 2 - alpha)
              .translate(xc, yc, z),
          );
        // Les deux tympans, du mur du vestibule et du mur du fond ; au fond, une lunette.
        const R2 = R + 0.35;
        const w = Math.sqrt(R2 * R2 - (HAUT - yc) * (HAUT - yc));
        const tr = Math.atan2(HAUT - yc, w);
        const tympan = (lunette: boolean) => {
          const f = new Shape();
          f.moveTo(xc + w, HAUT);
          f.absarc(xc, yc, R2, tr, Math.PI - tr, false);
          f.closePath();
          if (lunette) {
            const t = new Path();
            t.moveTo(xc - 2.4, HAUT + 0.2);
            t.lineTo(xc + 2.4, HAUT + 0.2);
            t.absarc(xc, HAUT + 0.2, 2.4, 0, Math.PI, false);
            t.closePath();
            f.holes.push(t);
          }
          return f;
        };
        ajouter(
          marbre,
          new ExtrudeGeometry(tympan(false), {
            depth: MUR_VESTIBULE,
            bevelEnabled: false,
          }).translate(0, 0, zMurV),
        );
        ajouter(
          marbre,
          new ExtrudeGeometry(tympan(true), { depth: E, bevelEnabled: false }).translate(
            0,
            0,
            Z_FOND - E,
          ),
        );
        for (const dx of [-0.8, 0.8])
          boite(
            marbre,
            xc + dx - 0.05,
            xc + dx + 0.05,
            HAUT + 0.2,
            HAUT + 2.5,
            Z_FOND - 0.55,
            Z_FOND - 0.45,
          );
      }
    }
    // L'encadrement d'or des portes.
    boite(or, -DEMI_PORTE - 1, -DEMI_PORTE, 0, HAUTEUR_PORTE + 1, E + 0.5, E);
    boite(or, DEMI_PORTE, DEMI_PORTE + 1, 0, HAUTEUR_PORTE + 1, E + 0.5, E);
    boite(or, -DEMI_PORTE - 1.4, DEMI_PORTE + 1.4, HAUTEUR_PORTE, HAUTEUR_PORTE + 1.3, E + 0.6, E);
    // L'entablement du portique, le fronton.
    const XP = 15.5;
    const ZP0 = 1;
    const ZP1 = 7.6;
    boite(marbre, -XP, XP, HP, HP + 0.2, ZP1, ZP0);
    boite(frise, -XP, XP, HP + 0.2, HP + 1.0, ZP1, ZP0);
    boite(marbre, -XP, XP, HP + 1.0, HP + 1.4, ZP1, ZP0);
    boite(or, -XP - 0.3, XP + 0.3, HP + 1.4, HP + 1.8, ZP1 + 0.3, ZP0);
    boite(marbre, -XP - 0.6, XP + 0.6, HP + 1.8, HP + 2.6, ZP1 + 0.6, ZP0);
    {
      const forme = new Shape();
      forme.moveTo(-XP - 0.6, 0);
      forme.lineTo(XP + 0.6, 0);
      forme.lineTo(0, 8.5);
      forme.closePath();
      ajouter(
        marbre,
        new ExtrudeGeometry(forme, { depth: ZP1 + 0.6 - ZP0, bevelEnabled: false }).translate(
          0,
          HP + 2.6,
          ZP0,
        ),
      );
      // Le tympan : un cadre mouluré, et au milieu deux rameaux de laurier d'or croisés.
      const tympan = new Shape();
      tympan.moveTo(-XP + 1.2, 0);
      tympan.lineTo(XP - 1.2, 0);
      tympan.lineTo(0, 6.2);
      tympan.closePath();
      const trou = new Path();
      trou.moveTo(-XP + 2.4, 0.35);
      trou.lineTo(XP - 2.4, 0.35);
      trou.lineTo(0, 5.3);
      trou.closePath();
      tympan.holes.push(trou);
      ajouter(
        marbre,
        new ExtrudeGeometry(tympan, { depth: 0.25, bevelEnabled: false }).translate(
          0,
          HP + 2.8,
          ZP1 + 0.6,
        ),
      );
      const feuille = new SphereGeometry(1, 6, 4).scale(0.42, 0.13, 0.08);
      const yl = HP + 4.4;
      const zl = ZP1 + 0.7;
      for (const sg of [-1, 1]) {
        // La tige, en arc, puis une feuille de part et d'autre tous les quarante centimètres.
        for (let k = 0; k < 9; k++) {
          const t = k / 8;
          const x = sg * (0.3 + t * 4.2);
          const y = yl - 0.6 * Math.sin(t * Math.PI * 0.9) + t * 1.4;
          const pente = Math.atan2(1.4 - 0.6 * Math.PI * 0.9 * Math.cos(t * Math.PI * 0.9), 4.2);
          for (const cote of [-1, 1]) {
            const angle = sg * pente + cote * 0.7;
            ajouter(
              or,
              feuille
                .clone()
                .translate(0.42, 0, 0)
                .rotateZ(sg > 0 ? angle : Math.PI - angle)
                .translate(x, y, zl),
            );
          }
        }
      }
      feuille.dispose();
    }

    // ---------- Dedans : sols, plafonds, parois ----------

    boite(dallageMiroir, -L, L, -0.6, 0, 0, Z_FOND);
    // Les rambardes : le long des balcons, sauf où s'ouvrent les passerelles, et au bord des
    // passerelles, sauf où arrivent les escaliers. Le plan (plan.ts) en tient le même compte.
    const zMur = Z_VESTIBULE - MUR_VESTIBULE;
    const xr = X_BALCON + 0.22;
    const rambardes: { long: 'x' | 'z'; c: number; de: number; a: number; y: number }[] = [];
    for (const p of PASSERELLES) {
      const y = p.etage * ETAGE;
      const zp0 = Math.max(p.z0, p.z1);
      const zp1 = Math.min(p.z0, p.z1);
      for (const s of [-1, 1]) {
        if (p.etage === 1) {
          // Au premier, la rambarde s'ouvre au-dessus de la volée de retour ; une autre
          // ferme le fond de sa trémie.
          const t = TREMIE_RETOUR;
          rambardes.push({ long: 'z', c: s * xr, de: zMur, a: t.z1, y });
          rambardes.push({ long: 'z', c: s * xr, de: t.z0, a: zp0, y });
          rambardes.push({ long: 'x', c: t.z0 - 0.22, de: s * X_BALCON, a: s * t.x1, y });
        } else rambardes.push({ long: 'z', c: s * xr, de: zMur, a: zp0, y });
        if (zp1 > Z_FOND + 1) rambardes.push({ long: 'z', c: s * xr, de: zp1, a: Z_FOND, y });
      }
    }
    {
      const y1 = ETAGE;
      // Les bords libres des passerelles.
      const [p1, p2] = PASSERELLES;
      rambardes.push({ long: 'x', c: p1.z0, de: -xr, a: xr, y: y1 });
      const y2 = 2 * ETAGE;
      for (const c of [p2.z0, p2.z1]) rambardes.push({ long: 'x', c, de: -xr, a: xr, y: y2 });
      // Au second, autour de la trémie du second escalier, dans l'aile de droite.
      const h = ESCALIER_HAUT;
      for (const c of [h.x0 - 0.22, h.x1 + 0.22])
        rambardes.push({ long: 'z', c, de: h.zHaut - 0.5, a: h.zBas - 0.22, y: y2 });
      rambardes.push({ long: 'x', c: h.zBas - 0.22, de: h.x0 - 0.22, a: h.x1 + 0.22, y: y2 });
    }
    for (const ra of rambardes) {
      const [a0, a1] = [Math.min(ra.de, ra.a), Math.max(ra.de, ra.a)];
      if (ra.long === 'z') {
        boite(marbre, ra.c - 0.18, ra.c + 0.18, ra.y + 1.0, ra.y + 1.2, a1, a0);
        const vers = Math.sign(ra.c);
        boite(marbre, ra.c - vers * 0.25, ra.c + vers * 0.22, ra.y - 0.9, ra.y + 0.05, a1, a0);
      } else {
        boite(marbre, a0, a1, ra.y + 1.0, ra.y + 1.2, ra.c - 0.18, ra.c + 0.18);
        boite(marbre, a0, a1, ra.y - 0.9, ra.y + 0.05, ra.c - 0.22, ra.c + 0.22);
      }
    }
    for (const etage of [1, 2]) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        // Au premier, la trémie de la volée latérale : le plancher s'arrête autour d'elle.
        // Au second, à droite, la trémie du second escalier.
        const h = ESCALIER_HAUT;
        const morceaux: [number, number, number, number][] =
          etage === 1
            ? [
                [X_BALCON, L, Z_VESTIBULE, TREMIE_RETOUR.z1],
                [X_BALCON, L, TREMIE_RETOUR.z0, Z_FOND],
                [TREMIE_RETOUR.x1, L, TREMIE_RETOUR.z1, TREMIE_RETOUR.z0],
              ]
            : s > 0
              ? [
                  [X_BALCON, L, Z_VESTIBULE, h.zHaut],
                  [X_BALCON, L, h.zBas, Z_FOND],
                  [X_BALCON, h.x0, h.zHaut, h.zBas],
                  [h.x1, L, h.zHaut, h.zBas],
                ]
              : [[X_BALCON, L, Z_VESTIBULE, Z_FOND]];
        for (const [xa, xb, za, zb] of morceaux) {
          boite(dallage, s * xa, s * xb, y - 0.6, y, za, zb);
          panneau(plafond, 'y-', s * xa, s * xb, za, zb, y - 0.66);
        }
      }
    }
    for (const p of PASSERELLES) {
      const y = p.etage * ETAGE;
      boite(dallage, -X_BALCON, X_BALCON, y - 0.6, y, p.z0, p.z1);
      panneau(plafond, 'y-', -X_BALCON, X_BALCON, p.z0, p.z1, y - 0.66);
    }
    panneau(plafond, 'y-', -L, L, 0, Z_VESTIBULE, HAUT - 0.06);
    for (const s of [-1, 1])
      panneau(plafond, 'y-', s * (X_ATRIUM - 0.95), s * X_BALCON, Z_VESTIBULE, Z_FOND, HAUT - 0.06);
    // Les escaliers, en marches de vingt centimètres, comme un escalier d'apparat ; la
    // marche du visiteur, elle, suit la pente (plan.ts).
    const balustresEscaliers: Vector3[] = [];
    const colonnesAuSol: Vector3[] = [];
    for (const [esc, y0, haut] of [
      [ESCALIER_BAS, 0, PALIER.y],
      [ESCALIER_HAUT, ETAGE, ETAGE],
      [{ ...RETOURS, x0: -RETOURS.x1, x1: -RETOURS.x0 }, PALIER.y, ETAGE - PALIER.y],
      [RETOURS, PALIER.y, ETAGE - PALIER.y],
    ] as const) {
      const n = Math.round(haut / 0.2);
      for (let k = 0; k < n; k++) {
        const za = esc.zBas + ((esc.zHaut - esc.zBas) * k) / n;
        const zb = esc.zBas + ((esc.zHaut - esc.zBas) * (k + 1)) / n;
        boite(
          marbre,
          esc.x0,
          esc.x1,
          y0 + ((k + 1) * haut) / n - 0.6,
          y0 + ((k + 1) * haut) / n,
          za,
          zb,
        );
        // La contremarche, un ton plus sombre : le filet d'ombre qui dessine chaque marche.
        const yh = y0 + ((k + 1) * haut) / n;
        const monte = esc.zHaut < esc.zBas;
        // Le nez de marche, qui déborde un peu et prend la lumière.
        boite(nez, esc.x0, esc.x1, yh - 0.05, yh + 0.005, za + (monte ? 0.04 : -0.04), za);
        panneau(
          contremarche,
          monte ? 'z+' : 'z-',
          esc.x0,
          esc.x1,
          yh - haut / n,
          yh,
          za + (monte ? 0.004 : -0.004),
        );
      }
      // Comme sur les images : de chaque côté, un mur d'échiffre de marbre plein, des
      // balustres qui suivent la pente, une main courante, et au départ un pilier à couronne d'or.
      const EP = 0.35;
      const longueur = esc.zHaut - esc.zBas;
      for (const [x, vers] of [
        [esc.x0, -1],
        [esc.x1, 1],
      ] as const) {
        const flanc = new Shape();
        // Posé sur le sol en bas ; au-dessus du vide de l'atrium, une bande sous la volée.
        flanc.moveTo(-esc.zBas, y0);
        flanc.lineTo(-esc.zHaut, y0 + haut);
        if (y0 > 0) {
          flanc.lineTo(-esc.zHaut, y0 + haut - 1.4);
          flanc.lineTo(-esc.zBas, y0 - 1.4);
        } else flanc.lineTo(-esc.zHaut, y0);
        flanc.closePath();
        const xa = vers < 0 ? x - EP : x;
        ajouter(
          marbre,
          new ExtrudeGeometry(flanc, { depth: EP, bevelEnabled: false })
            .rotateY(Math.PI / 2)
            .translate(xa, 0, 0),
        );
        const xc = xa + EP / 2;
        const g = new BoxGeometry(0.42, 0.2, Math.hypot(haut, longueur));
        const pente = Math.atan2(haut, Math.abs(longueur));
        g.rotateX(esc.zHaut < esc.zBas ? pente : -pente).translate(
          xc,
          y0 + haut / 2 + 1.1,
          (esc.zBas + esc.zHaut) / 2,
        );
        ajouter(marbre, g);
        for (let t = 0.03; t < 0.99; t += 0.6 / Math.abs(longueur)) {
          balustresEscaliers.push(new Vector3(xc, y0 + haut * t, esc.zBas + longueur * t));
        }
        const zp = esc.zBas - Math.sign(longueur) * 0.4;
        boite(marbre, xc - 0.35, xc + 0.35, y0, y0 + 1.7, zp - 0.45, zp + 0.45);
        boite(marbre, xc - 0.42, xc + 0.42, y0 + 1.7, y0 + 1.85, zp - 0.55, zp + 0.55);
        ajouter(
          or,
          new TorusGeometry(0.24, 0.03, 4, 14).translate(
            xc,
            y0 + 0.95,
            zp - Math.sign(longueur) * 0.46,
          ),
        );
      }
    }
    // L'escalier d'honneur des images : au haut de la volée centrale, un palier qui va d'un
    // bord à l'autre de l'atrium ; à chaque bout, la volée de retour (plus haut) remonte vers
    // l'entrée. Sous les ailes du palier, une arcade où l'on passe.
    {
      const { y: yp, z0: zp0, z1: zp1 } = PALIER;
      const e = ESCALIER_BAS;
      boite(marbre, e.x0, e.x1, 0, yp, zp0, zp1);
      // La balustrade du fond, d'un bout à l'autre du palier.
      boite(marbre, -RETOURS.x1, RETOURS.x1, yp + 1.0, yp + 1.2, zp1 + 0.01, zp1 + 0.37);
      for (let x = -RETOURS.x1 + 0.3; x < RETOURS.x1 - 0.1; x += 0.6)
        balustresEscaliers.push(new Vector3(x, yp, zp1 + 0.19));
      // Sous chaque volée de retour, un rampant lisse, comme sur les images.
      const longueurR = RETOURS.zHaut - RETOURS.zBas;
      const penteR = Math.atan2(ETAGE - yp, longueurR);
      for (const s of [-1, 1])
        ajouter(
          marbre,
          new BoxGeometry(RETOURS.x1 - RETOURS.x0, 0.3, Math.hypot(longueurR, ETAGE - yp))
            .rotateX(-penteR)
            .translate(
              (s * (RETOURS.x0 + RETOURS.x1)) / 2,
              (yp + ETAGE) / 2 - 0.75,
              (RETOURS.zBas + RETOURS.zHaut) / 2,
            ),
        );
      for (const s of [-1, 1]) {
        // L'aile du palier, une dalle sur l'arcade.
        boite(marbre, s * e.x1, s * RETOURS.x1, yp - 0.6, yp, zp0, zp1);
        // Au bord du vide, entre la volée centrale et la volée de retour, une balustrade.
        boite(
          marbre,
          s * e.x1,
          s * (RETOURS.x0 - 0.35),
          yp + 1.0,
          yp + 1.2,
          zp0 - 0.37,
          zp0 - 0.01,
        );
        for (let u = e.x1 + 0.3; u < RETOURS.x0 - 0.4; u += 0.6)
          balustresEscaliers.push(new Vector3(s * u, yp, zp0 - 0.19));
        // Au bout du palier, côté aile, une balustrade ferme le vide jusqu'à la colonnade :
        // dans l'alignement de celle de la volée de retour.
        const xg = s * (RETOURS.x1 + 0.175);
        boite(marbre, s * RETOURS.x1, s * (RETOURS.x1 + 0.4), yp - 0.6, yp, zp0, zp1);
        boite(marbre, xg - 0.21, xg + 0.21, yp + 1.0, yp + 1.2, zp1 + 0.01, zp0 - 0.4);
        for (let z = zp1 + 0.4; z < zp0 - 0.7; z += 0.6)
          balustresEscaliers.push(new Vector3(xg, yp, z));
        // L'arcade sous l'aile du palier : deux murs percés d'un grand arc.
        const a0 = e.x1 + 0.8;
        const a1 = RETOURS.x1 - 0.8;
        const cu = (a0 + a1) / 2;
        const ra = (a1 - a0) / 2;
        const naissance = Math.max(0.5, yp - 0.6 - ra - 0.4);
        const mur = new Shape();
        mur.moveTo(s * e.x1, 0);
        mur.lineTo(s * a0, 0);
        mur.lineTo(s * a0, naissance);
        for (let i = 1; i <= 16; i++) {
          const t = Math.PI - (Math.PI * i) / 16;
          mur.lineTo(s * (cu + ra * Math.cos(t)), naissance + ra * Math.sin(t));
        }
        mur.lineTo(s * a1, 0);
        mur.lineTo(s * RETOURS.x1, 0);
        mur.lineTo(s * RETOURS.x1, yp - 0.6);
        mur.lineTo(s * e.x1, yp - 0.6);
        mur.closePath();
        for (const z of [zp0 - 0.35, zp1])
          ajouter(
            marbre,
            new ExtrudeGeometry(mur, { depth: 0.35, bevelEnabled: false }).translate(0, 0, z),
          );
      }
    }
    // Les parois peintes sont posées avec les murs, percées des mêmes fenêtres.
    // Le mur du vestibule, aux étages : il ferme les ailes du côté de l'entrée.
    for (const s of [-1, 1]) {
      boite(marbre, s * L, s * X_BALCON, ETAGE - 0.6, HAUT, Z_VESTIBULE, zMur);
      panneau(paroi, 'z+', s * L, s * X_BALCON, ETAGE, HAUT, zMur - 0.05);
    }
    // L'entablement au-dessus de chaque colonnade : filet d'or, frise ivoire, corniche de marbre.
    for (let etage = 0; etage < 3; etage++) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        const x0 = s * (X_ATRIUM - 0.8);
        const x1 = s * (X_ATRIUM + 0.8);
        boite(or, x0, x1, y + COLONNADE - 0.14, y + COLONNADE, zMur, Z_FOND);
        boite(frise, x0, x1, y + COLONNADE, y + COLONNADE + 0.8, zMur, Z_FOND);
        boite(
          marbre,
          s * (X_ATRIUM - 0.95),
          s * (X_ATRIUM + 0.95),
          y + COLONNADE + 0.8,
          y + ETAGE - 0.6,
          zMur,
          Z_FOND,
        );
      }
    }

    // ---------- Les colonnes, en instances ----------

    const instances = (geo: BufferGeometry, m: Material, places: readonly Vector3[]) => {
      const im = new InstancedMesh(garder(geo), m, places.length);
      const mat = new Matrix4();
      const q = new Quaternion();
      const un = new Vector3(1, 1, 1);
      places.forEach((p, i) => {
        im.setMatrixAt(i, mat.compose(p, q, un));
      });
      im.computeBoundingSphere();
      im.castShadow = ombres;
      im.receiveShadow = ombres;
      scene.add(im);
    };
    {
      const [fut, chap] = colonne(HP, 1.25, 24);
      const places: Vector3[] = [];
      // Quatre colonnes, deux de chaque côté de la porte, comme sur la façade des images.
      for (const x of [-13, -6.5, 6.5, 13]) places.push(new Vector3(x, 0, 6));
      instances(fut, marbre, places);
      instances(chap, or, places);
    }
    {
      // Les colonnes intérieures, de marbre blanc cannelé, à chapiteau d'or.
      const cote = niveau === 'diorama' ? 12 : 20;
      const [fut, chap] = colonne(COLONNADE - 0.14, 0.75, cote);
      const places: Vector3[] = [];
      for (let etage = 1; etage < 3; etage++) {
        for (const c of placesColonnes()) places.push(new Vector3(c.x, etage * ETAGE, c.z));
      }
      instances(fut, marbre, places);
      instances(chap, or, places);
      colonnesAuSol.push(...places);
      // Au rez-de-chaussée, comme sur les images : une arcade. Des colonnes plus courtes,
      // et sur leurs chapiteaux des arcs en plein cintre qui portent l'entablement.
      const ARC = 7.6;
      const [futBas, chapBas] = colonne(ARC, 0.75, cote);
      const bas = placesColonnes().map((c) => new Vector3(c.x, 0, c.z));
      instances(futBas, marbre, bas);
      instances(chapBas, or, bas);
      colonnesAuSol.push(...bas);
      const haut = COLONNADE - 0.14;
      const ep = 1.2;
      for (const s of [-1, 1]) {
        const zs = bas.filter((p) => Math.sign(p.x) === s).map((p) => p.z);
        for (let i = 1; i < zs.length; i++) {
          const z1 = zs[i - 1] ?? 0;
          const z2 = zs[i] ?? 0;
          // Dans le plan de l'arcade, u = −z : l'arc tourné d'un quart de tour tombe en place.
          const u1 = -z1;
          const u2 = -z2;
          const m = (u1 + u2) / 2;
          const rayon = (u2 - u1) / 2 - 1.07;
          const f = new Shape();
          f.moveTo(u1, ARC);
          f.lineTo(m - rayon, ARC);
          f.absarc(m, ARC, rayon, Math.PI, 0, true);
          f.lineTo(u2, ARC);
          f.lineTo(u2, haut);
          f.lineTo(u1, haut);
          f.closePath();
          ajouter(
            marbre,
            new ExtrudeGeometry(f, { depth: ep, bevelEnabled: false, curveSegments: 14 })
              .rotateY(Math.PI / 2)
              .translate(s * X_ATRIUM - ep / 2, 0, 0),
          );
        }
        const xa = s * X_ATRIUM;
        const premier = zs[0] ?? zMur;
        const dernier = zs[zs.length - 1] ?? Z_FOND;
        boite(marbre, xa - ep / 2, xa + ep / 2, ARC, haut, premier, zMur);
        boite(marbre, xa - ep / 2, xa + ep / 2, ARC, haut, Z_FOND, dernier);
      }
    }
    if (r.decor) {
      // Les balustres, sous chaque main courante.
      const g = profil(
        [
          [0.12, 0],
          [0.16, 0.12],
          [0.1, 0.3],
          [0.17, 0.55],
          [0.08, 0.85],
          [0.12, 1],
        ],
        6,
      );
      const places: Vector3[] = [];
      for (const ra of rambardes) {
        const [a0, a1] = [Math.min(ra.de, ra.a), Math.max(ra.de, ra.a)];
        for (let v = a0 + 0.3; v < a1 - 0.1; v += 0.6) {
          places.push(ra.long === 'z' ? new Vector3(ra.c, ra.y, v) : new Vector3(v, ra.y, ra.c));
        }
      }
      // La balustrade du toit, comme sur la façade des images : devant, de part et d'autre
      // du fronton, et le long des deux côtés ; des dés tous les six mètres, une main courante.
      const yt = HAUT + 1.6;
      const xb = L + E - 0.1;
      const zb = E - 0.1;
      for (const s of [-1, 1]) {
        for (let x = XP + 1.2; x < xb - 0.3; x += 0.6) places.push(new Vector3(s * x, yt, zb));
        for (let z = zb - 0.6; z > Z_FOND - E + 0.4; z -= 0.6)
          places.push(new Vector3(s * xb, yt, z));
        boite(marbre, s * (XP + 0.7), s * (xb + 0.2), yt + 1.0, yt + 1.2, zb - 0.2, zb + 0.2);
        boite(marbre, s * (xb - 0.2), s * (xb + 0.2), yt + 1.0, yt + 1.2, zb + 0.2, Z_FOND - E);
        for (let x = XP + 0.9; x < xb; x += 6)
          boite(marbre, s * (x - 0.25), s * (x + 0.25), yt, yt + 1.35, zb - 0.25, zb + 0.25);
        for (let z = zb; z > Z_FOND - E; z -= 6)
          boite(marbre, s * (xb - 0.25), s * (xb + 0.25), yt, yt + 1.35, z - 0.25, z + 0.25);
      }
      places.push(...balustresEscaliers, ...balustresFacade);
      instances(g, marbre, places);
    }

    // ---------- Le mobilier et le décor ----------

    const anime: { maille: Mesh; base: number; phase: number }[] = [];
    /** Les ombres de contact à poser au sol : où, et sur quelle largeur et profondeur. */
    const contacts: { x: number; y: number; z: number; l: number; p: number }[] = [];
    const flammeMatiere = garder(new MeshBasicMaterial({ color: '#ff9a2e' }));
    const coeurMatiere = garder(new MeshBasicMaterial({ color: '#ffe08a' }));
    const geoFlamme = garder(new CylinderGeometry(0, 0.26, 0.95, 10).translate(0, 0.47, 0));
    const geoCoeur = garder(new CylinderGeometry(0, 0.15, 0.6, 8).translate(0, 0.3, 0));
    /** Un brasero : une vasque de bronze sur un socle de marbre ceint d'une couronne d'or. */
    const brasero = (x: number, y: number, z: number) => {
      contacts.push({ x, y, z, l: 2.1, p: 2.1 });
      boite(marbre, x - 0.6, x + 0.6, y, y + 0.15, z - 0.6, z + 0.6);
      boite(marbre, x - 0.5, x + 0.5, y + 0.15, y + 1.1, z - 0.5, z + 0.5);
      boite(marbre, x - 0.58, x + 0.58, y + 1.1, y + 1.22, z - 0.58, z + 0.58);
      for (const [dx, dz, ry] of [
        [0, 0.51, 0],
        [0, -0.51, 0],
        [0.51, 0, Math.PI / 2],
        [-0.51, 0, Math.PI / 2],
      ] as const)
        ajouter(
          or,
          new TorusGeometry(0.2, 0.025, 4, 12).rotateY(ry).translate(x + dx, y + 0.65, z + dz),
        );
      ajouter(bronze, new CylinderGeometry(0.12, 0.2, 0.25, 10).translate(x, y + 1.34, z));
      ajouter(bronze, new CylinderGeometry(0.6, 0.22, 0.35, 16).translate(x, y + 1.6, z));
      ajouter(
        or,
        new TorusGeometry(0.6, 0.05, 6, 20).rotateX(Math.PI / 2).translate(x, y + 1.78, z),
      );
      for (const [geo, m, base] of [
        [geoFlamme, flammeMatiere, 1],
        [geoCoeur, coeurMatiere, 1],
      ] as const) {
        const f = new Mesh(geo, m);
        f.position.set(x, y + 1.75, z);
        scene.add(f);
        anime.push({ maille: f, base, phase: hacher(`${x}/${z}/${y}`) * 10 });
      }
    };
    /**
     * Un buste de marbre sur un haut piédestal, comme sur les images : une base, un dé, une
     * corniche ; un piédouche, des épaules drapées, le cou, la tête.
     */
    const geoBuste = garder(
      profil(
        [
          [0.26, 0],
          [0.3, 0.08],
          [0.16, 0.2],
          [0.2, 0.3],
          [0.52, 0.42],
          [0.6, 0.68],
          [0.56, 0.9],
          [0.3, 1.02],
          [0.14, 1.08],
          [0.13, 1.22],
          [0, 1.22],
        ],
        14,
      ).scale(1.25, 1, 0.75),
    );
    // La tête, regard vers +z : le crâne, une chevelure bouclée (une sphère à facettes
    // bosselée, posée haut et en arrière pour dégager le visage), l'arcade, le nez, le menton.
    const chevelure = new IcosahedronGeometry(0.265, 2);
    {
      const p = chevelure.attributes.position;
      if (p)
        for (let i = 0; i < p.count; i++) {
          const v = new Vector3(p.getX(i), p.getY(i), p.getZ(i));
          const k = 1 + 0.07 * Math.sin(v.x * 41) * Math.sin(v.y * 37) * Math.sin(v.z * 43);
          v.multiplyScalar(k);
          p.setXYZ(i, v.x, v.y, v.z);
        }
      chevelure.computeVertexNormals();
    }
    const geoTete = [
      new SphereGeometry(0.25, 12, 9).scale(0.9, 1.15, 1),
      chevelure.scale(0.95, 1.05, 1).translate(0, 0.07, -0.05),
      new BoxGeometry(0.2, 0.035, 0.05).translate(0, 0.07, 0.215),
      new BoxGeometry(0.055, 0.12, 0.08).rotateX(-0.3).translate(0, -0.015, 0.235),
      new SphereGeometry(0.08, 8, 6).scale(1, 0.8, 0.9).translate(0, -0.2, 0.16),
    ].map(garder);
    const statue = (x: number, y: number, z: number, tourne = 0) => {
      contacts.push({ x, y, z, l: 2.2, p: 2.2 });
      boite(marbre, x - 0.62, x + 0.62, y, y + 0.22, z - 0.62, z + 0.62);
      boite(marbre, x - 0.48, x + 0.48, y + 0.22, y + 1.5, z - 0.48, z + 0.48);
      boite(marbre, x - 0.58, x + 0.58, y + 1.5, y + 1.64, z - 0.58, z + 0.58);
      ajouter(
        marbre,
        geoBuste
          .clone()
          .rotateY(tourne)
          .translate(x, y + 1.64, z),
      );
      for (const g of geoTete)
        ajouter(
          marbre,
          g
            .clone()
            .rotateY(tourne)
            .translate(x, y + 1.64 + 1.42, z),
        );
    };
    /** Une amphore de terre cuite à anse d'or, sur un petit socle. */
    const geoAmphore = profil(
      [
        [0.05, 0],
        [0.22, 0.1],
        [0.5, 0.6],
        [0.55, 0.95],
        [0.3, 1.35],
        [0.17, 1.6],
        [0.24, 1.75],
        [0, 1.75],
      ],
      16,
    );
    const amphore = (x: number, y: number, z: number) => {
      contacts.push({ x, y, z, l: 1.8, p: 1.8 });
      boite(marbre, x - 0.5, x + 0.5, y, y + 0.9, z - 0.5, z + 0.5);
      ajouter(terre, geoAmphore.clone().translate(x, y + 0.9, z));
      ajouter(
        or,
        new TorusGeometry(0.22, 0.04, 6, 16).rotateX(Math.PI / 2).translate(x, y + 2.25, z),
      );
    };
    /** Un banc de marbre, au milieu d'une salle. */
    const banc = (x: number, y: number, z: number) => {
      contacts.push({ x, y, z, l: 2, p: 5.2 });
      boite(marbre, x - 0.6, x + 0.6, y + 0.42, y + 0.55, z - 2, z + 2);
      for (const dz of [-1.6, 1.6])
        boite(marbre, x - 0.45, x + 0.45, y, y + 0.42, z + dz - 0.25, z + dz + 0.25);
    };

    // Le vestibule : deux statues, quatre braseros, et le nom du musée au-dessus des portes.
    statue(-14, 0, -6);
    statue(14, 0, -6);
    for (const [x, z] of [
      [-9.5, -3],
      [9.5, -3],
      [-9.5, -12],
      [9.5, -12],
    ] as const) {
      brasero(x, 0, z);
    }
    // Au pied de l'escalier d'honneur, un brasero de chaque côté, comme sur les images.
    for (const s of [-1, 1]) brasero(s * 5.2, 0, ESCALIER_BAS.zBas + 0.4);
    // Dehors, sur le parvis : des braseros en double rang.
    for (let k = 0; k < 4; k++)
      for (const x of [-12, 12]) brasero(x, Y_PARVIS, Z_PARVIS + 6 + k * 10);
    // Comme sur la façade des images : deux bustes de part et d'autre de la porte, des
    // vasques fleuries sur les socles de l'escalier, des cyprès aux angles du parvis.
    statue(-9.75, 0, 3.6);
    statue(9.75, 0, 3.6);
    const feuillage = matiere({
      couleur: '#58743a',
      rugosite: 0.9,
      metallique: 0,
      lueur: '#18240c',
      mate: true,
    });
    const cypres = matiere({
      couleur: '#34502a',
      rugosite: 0.9,
      metallique: 0,
      lueur: '#0e1a08',
      mate: true,
    });
    const geoVasque = profil(
      [
        [0.3, 0],
        [0.36, 0.1],
        [0.18, 0.26],
        [0.24, 0.36],
        [0.62, 0.6],
        [0.74, 0.86],
        [0.66, 0.96],
        [0, 0.96],
      ],
      16,
    );
    const vasque = (x: number, y: number, z: number) => {
      ajouter(marbre, geoVasque.clone().scale(1.3, 1.3, 1.3).translate(x, y, z));
      ajouter(
        feuillage,
        new SphereGeometry(0.9, 10, 7).scale(1, 0.75, 1).translate(x, y + 1.35, z),
      );
    };
    for (const s of [-1, 1]) {
      vasque(s * 20, 1, (Z_MARCHES + Z_PARVIS) / 2);
      for (const z of CYPRES_PARVIS) {
        const x = s * X_CYPRES_PARVIS;
        ajouter(cypres, new CylinderGeometry(0.05, 1.15, 8.5, 10).translate(x, Y_PARVIS + 5.25, z));
        ajouter(cypres, new CylinderGeometry(1.15, 0.9, 1.2, 10).translate(x, Y_PARVIS + 0.6, z));
      }
    }
    geoVasque.dispose();
    // Autour de l'édifice, comme sur l'image de l'aile : un soubassement de pierre sous
    // une moulure, une pelouse, et le long de chaque aile une allée dallée, ses bancs, une
    // haie et une file de cyprès.
    boite(pierre, -L - E - 0.3, L + E + 0.3, Y_PARVIS - 0.2, -0.75, Z_FOND - E - 0.3, E + 1.5);
    boite(marbre, -L - E - 0.45, L + E + 0.45, -0.75, -0.45, Z_FOND - E - 0.45, E + 1.65);
    panneau(pelouse, 'y+', -360, 360, -420, 300, Y_PARVIS - 0.15);
    for (const s of [-1, 1]) {
      const x0 = s * (L + E + 0.45);
      const x1 = s * (L + E + 8.5);
      panneau(
        dallage,
        'y+',
        Math.min(x0, x1),
        Math.max(x0, x1),
        Z_FOND - 12,
        Z_PARVIS,
        Y_PARVIS - 0.02,
      );
      const xh = s * (L + E + 9.5);
      boite(
        feuillage,
        xh - 0.6,
        xh + 0.6,
        Y_PARVIS - 0.1,
        Y_PARVIS + 1.1,
        Z_FOND - 12,
        Z_PARVIS - 2,
      );
      if (r.decor) for (const z of BANCS_ALLEE) banc(s * X_BANCS_ALLEE, Y_PARVIS, z);
      for (let z = Z_PARVIS - 8; z > Z_FOND - 10; z -= 12) {
        const x = s * (L + E + 12);
        ajouter(cypres, new CylinderGeometry(0.05, 1.15, 8.5, 10).translate(x, Y_PARVIS + 5.25, z));
        ajouter(cypres, new CylinderGeometry(1.15, 0.9, 1.2, 10).translate(x, Y_PARVIS + 0.6, z));
      }
    }
    // Derrière le fond, l'allée fait le tour : son dallage, une haie qui ferme le jardin,
    // et une file de cyprès au-delà.
    panneau(
      dallage,
      'y+',
      -L - E - 8.5,
      L + E + 8.5,
      Z_FOND - 12,
      Z_FOND - E - 0.45,
      Y_PARVIS - 0.02,
    );
    boite(
      feuillage,
      -L - E - 10.1,
      L + E + 10.1,
      Y_PARVIS - 0.1,
      Y_PARVIS + 1.1,
      Z_FOND - 13.2,
      Z_FOND - 12,
    );
    for (let x = -36; x <= 36; x += 12) {
      const z = Z_FOND - 16;
      ajouter(cypres, new CylinderGeometry(0.05, 1.15, 8.5, 10).translate(x, Y_PARVIS + 5.25, z));
      ajouter(cypres, new CylinderGeometry(1.15, 0.9, 1.2, 10).translate(x, Y_PARVIS + 0.6, z));
    }
    // Le paysage : le musée n'est pas posé au milieu de nulle part. Une avenue de cyprès
    // prolonge le parvis, des bosquets parsèment la pelouse, des collines puis des monts
    // ferment l'horizon, voilés par la brume. Tirés d'un hasard fixe : le même pour tous.
    {
      let graine = 20462006;
      const hasard = () => {
        graine = (graine * 1664525 + 1013904223) % 4294967296;
        return graine / 4294967296;
      };
      const sol0 = Y_PARVIS - 0.15;
      // L'avenue, dallée, bordée de cyprès, jusqu'au loin.
      panneau(dallage, 'y+', -7, 7, Z_FIN_PARVIS, 230, Y_PARVIS - 0.05);
      for (const s of [-1, 1])
        for (let z = Z_FIN_PARVIS + 6; z < 230; z += 9) {
          const x = s * 10;
          ajouter(cypres, new CylinderGeometry(0.05, 1.1, 8, 8).translate(x, sol0 + 5, z));
          ajouter(cypres, new CylinderGeometry(1.1, 0.85, 1.1, 8).translate(x, sol0 + 0.55, z));
        }
      // Des bosquets d'arbres ronds sur la pelouse, hors de l'avenue et loin des murs.
      const tronc = matiere({ couleur: '#6b5038', rugosite: 0.95, metallique: 0, mate: true });
      const arbre = (x: number, z: number, t: number) => {
        ajouter(
          tronc,
          new CylinderGeometry(0.22 * t, 0.32 * t, 3 * t, 6).translate(x, sol0 + 1.5 * t, z),
        );
        ajouter(
          feuillage,
          new SphereGeometry(2.4 * t, 9, 6).scale(1, 0.85, 1).translate(x, sol0 + 4.6 * t, z),
        );
        ajouter(
          feuillage,
          new SphereGeometry(1.7 * t, 8, 5).translate(x + 1.3 * t, sol0 + 3.8 * t, z + 0.6 * t),
        );
      };
      const nBosquets = r.decor ? 26 : 12;
      for (let b = 0; b < nBosquets; b++) {
        const angle = hasard() * Math.PI * 2;
        const rayon = 75 + hasard() * 110;
        const cx = Math.sin(angle) * rayon;
        const cz = -40 + Math.cos(angle) * rayon;
        for (let k = 0; k < 4; k++) {
          const x = cx + (hasard() - 0.5) * 16;
          const z = cz + (hasard() - 0.5) * 16;
          // Ni sur l'avenue ni sur le parvis, ni contre l'édifice et ses allées.
          if (Math.abs(x) < 16 && z > Z_PARVIS - 5) continue;
          if (Math.abs(x) < L + E + 20 && z > Z_FOND - 25 && z < Z_FIN_PARVIS) continue;
          arbre(x, z, 0.8 + hasard() * 0.7);
        }
      }
      // Les collines, puis les monts : des dômes aplatis, à demi enfouis, de plus en plus pâles.
      const colline = matiere({ couleur: '#7e9258', rugosite: 1, metallique: 0, mate: true });
      const mont = matiere({ couleur: '#9aa6a0', rugosite: 1, metallique: 0, mate: true });
      for (let i = 0; i < 30; i++) {
        const angle = (i / 30) * Math.PI * 2 + hasard() * 0.15;
        const rayon = 215 + hasard() * 40;
        const largeur = 45 + hasard() * 35;
        ajouter(
          colline,
          new SphereGeometry(1, 14, 6, 0, Math.PI * 2, 0, Math.PI / 2)
            .scale(largeur, 12 + hasard() * 16, largeur * 0.7)
            .rotateY(-angle)
            .translate(Math.sin(angle) * rayon, sol0 - 1, -40 + Math.cos(angle) * rayon),
        );
      }
      for (let i = 0; i < 22; i++) {
        const angle = (i / 22) * Math.PI * 2 + hasard() * 0.2;
        const rayon = 330 + hasard() * 50;
        const haut = 40 + hasard() * 45;
        ajouter(
          mont,
          new CylinderGeometry(12, 50 + hasard() * 30, haut, 12).translate(
            Math.sin(angle) * rayon,
            sol0 + haut / 2 - 3,
            -40 + Math.cos(angle) * rayon,
          ),
        );
      }
    }
    // Le fond de l'atrium : une statue face à l'entrée.
    statue(0, 0, Z_FOND + 6);

    for (const aile of disposition.ailes) {
      const y = aile.etage * ETAGE;
      const s = aile.cote;
      if (r.decor) {
        for (const z of [-30, -52, -74]) banc(s * 19, y, z);
        amphore(s * 27, y, Z_VESTIBULE - 2.5);
        amphore(s * 27, y, Z_FOND + 2);
        amphore(s * (X_ATRIUM + 2.5), y, Z_FOND + 2);
        statue(s * 18, y, Z_FOND + 2.2);
      }
    }
    // Les statues de l'atrium, entre les colonnes du rez-de-chaussée.
    if (r.decor) {
      for (const z of [-24, -36, -78])
        for (const x of [-8.5, 8.5]) statue(x, 0, z, (-Math.sign(x) * Math.PI) / 2);
    }

    // Les pilastres de marbre à chapiteau d'or, en vrai relief, tous les six mètres le long
    // des murs des salles : sauf derrière un tableau ou sous le nom de la salle.
    const PROFONDEUR = 0.24;
    const pilastre = (s: number, z: number, y: number) => {
      const xm = s * L;
      const xp = s * (L - PROFONDEUR);
      boite(marbre, xm, s * (L - PROFONDEUR - 0.06), y, y + 1.1, z - 0.55, z + 0.55);
      boite(pierre, xm, xp, y + 1.1, y + 8.6, z - 0.4, z + 0.4);
      boite(or, xm, s * (L - PROFONDEUR - 0.1), y + 8.6, y + 9.0, z - 0.55, z + 0.55);
    };
    for (let etage = 0; etage < 3; etage++) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        for (let z = -24; z > Z_FOND + 2; z -= 6) {
          const cache = [...disposition.expositions.values()].some(
            (e) => e.etage === etage && Math.sign(e.x) === s && Math.abs(e.z - z) < 2.6,
          );
          if (!cache) pilastre(s, z, y);
        }
      }
    }

    // Le pavement : des bandes de marbre rouge brun incrustées, qui dessinent un grand
    // cadre par salle et un par travée de l'atrium. À peine au-dessus des dalles.
    const BANDE = 0.32;
    const EPAIS = 0.012;
    const cadreAuSol = (x0: number, x1: number, z0: number, z1: number, y: number) => {
      boite(incrustation, x0, x1, y, y + EPAIS, z0, z0 - BANDE);
      boite(incrustation, x0, x1, y, y + EPAIS, z1 + BANDE, z1);
      boite(incrustation, x0, x0 + BANDE, y, y + EPAIS, z0 - BANDE, z1 + BANDE);
      boite(incrustation, x1 - BANDE, x1, y, y + EPAIS, z0 - BANDE, z1 + BANDE);
    };
    for (let etage = 0; etage < 3; etage++) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        // Au second, à droite, les cadres commencent après la trémie du second escalier.
        const xi = s * (etage === 2 && s > 0 ? ESCALIER_HAUT.x1 + 0.6 : X_ATRIUM + 1.6);
        const xe = s * (L - 3.6);
        const [x0, x1] = [Math.min(xi, xe), Math.max(xi, xe)];
        // Trois cadres par salle, séparés là où il n'y a pas de banc.
        const coupes = [zMur - 4.5, -41, -63, Z_FOND + 4];
        for (let k = 0; k < coupes.length - 1; k++) {
          cadreAuSol(x0, x1, (coupes[k] ?? 0) - 0.4, (coupes[k + 1] ?? 0) + 0.4, y);
        }
      }
    }
    // Au rez-de-chaussée, le vestibule et la nef de l'atrium, de part et d'autre des escaliers.
    cadreAuSol(-L + 3, L - 3, -2, Z_VESTIBULE + 2, 0);
    cadreAuSol(-X_BALCON + 1.5, X_BALCON - 1.5, Z_VESTIBULE - 1, ESCALIER_BAS.zBas + 2, 0);
    cadreAuSol(-X_BALCON + 1.5, X_BALCON - 1.5, PALIER.z1 - 2, Z_FOND + 1.5, 0);

    // Les tentures qui tombent des balcons : une géométrie, une matière par couleur.
    const venteTentures = { value: 0 };
    // Elles ondulent doucement, le bas plus que le haut : le sommet de la géométrie bouge
    // dans le shader, rien n'est recalculé ici. Immobiles en mouvement réduit.
    const HT = ETAGE - 1.8;
    const geoTenture = garder(new PlaneGeometry(2.6, HT, 4, r.decor ? 14 : 1));
    const matTentures = new Map<string, MeshLambertMaterial>();
    const tenture = (teinte: string) => {
      let m = matTentures.get(teinte);
      if (!m) {
        m = garder(
          new MeshLambertMaterial({
            map: garder(texteTenture(teinte)),
            transparent: true,
            alphaTest: 0.5,
            side: DoubleSide,
            emissive: '#ffffff',
            emissiveIntensity: 0.25,
          }),
        );
        if (m.map) m.emissiveMap = m.map;
        m.onBeforeCompile = (shader) => {
          shader.uniforms.vente = venteTentures;
          shader.vertexShader = `uniform float vente;\n${shader.vertexShader}`.replace(
            '#include <begin_vertex>',
            `#include <begin_vertex>
            float pend = 1.0 - uv.y;
            float phase = modelMatrix[3].z * 0.37 + modelMatrix[3].x * 0.21;
            transformed.z += pend * pend * 0.28 * sin(vente * 1.3 + position.y * 0.55 + phase)
              + pend * 0.06 * sin(vente * 2.7 + position.x * 2.1 + phase);`,
          );
        };
        matTentures.set(teinte, m);
      }
      return new Mesh(geoTenture, m);
    };
    for (const etage of [1, 2]) {
      const teinte = etage % 2 ? LAPIS : CRAMOISI;
      for (const s of [-1, 1]) {
        for (const z of [-27, -37, -57]) {
          const t = tenture(teinte);
          t.position.set(s * (X_BALCON - 0.12), etage * ETAGE - 0.9 - HT / 2, z);
          t.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          t.receiveShadow = ombres;
          scene.add(t);
        }
      }
    }
    // Sur la façade : le bleu entre les fenêtres près du portique, le rouge devant les
    // fenêtres des pavillons, comme sur les images.
    for (const [x, teinte, zt] of [
      [20.9, LAPIS, E + 0.2],
      [26.5, CRAMOISI, E + 1.2 + 0.9],
    ] as const) {
      for (const s of [-1, 1]) {
        const t = tenture(teinte);
        t.scale.x = 0.82;
        t.position.set(s * x, 2 * ETAGE - 1 - HT / 2, zt);
        t.receiveShadow = ombres;
        scene.add(t);
      }
    }
    const plaque = (
      texte: string,
      x: number,
      y: number,
      z: number,
      lacet: number,
      haut: number,
      fond: string | null,
      encre: string,
    ) => {
      const { tex, rapport } = texteInscription(texte, fond, encre);
      garder(tex);
      const m = new Mesh(
        garder(new PlaneGeometry(haut * rapport, haut)),
        garder(
          new MeshBasicMaterial({
            map: tex,
            transparent: fond === null,
            alphaTest: fond === null ? 0.3 : 0,
          }),
        ),
      );
      m.position.set(x, y, z);
      m.rotation.y = lacet;
      scene.add(m);
    };
    plaque('RÉMANENCE', 0, HP + 0.6, ZP1 + 0.02, 0, 1.15, '#1d4fa6', '#f7d97a');
    plaque(
      'MVSÉE · DES · RÉVSSITES · DE · L’HVMANITÉ',
      0,
      HAUTEUR_PORTE + DEMI_PORTE + 1.6,
      E + 0.02,
      0,
      1.0,
      null,
      '#9a6a14',
    );
    for (const aile of disposition.ailes) {
      const salle = o.salles.find((x) => x.id === aile.salle);
      if (!salle) continue;
      const y = aile.etage * ETAGE + COLONNADE + 0.4;
      const s = aile.cote;
      // Sur l'entablement, côté atrium : on lit le nom de la salle depuis les balcons d'en face.
      plaque(
        salle.nom.toUpperCase(),
        s * (X_ATRIUM - 0.82),
        y,
        -42,
        s > 0 ? -Math.PI / 2 : Math.PI / 2,
        0.62,
        IVOIRE,
        LAPIS,
      );
      // Et dans la salle, à l'entrée.
      plaque(
        salle.nom.toUpperCase(),
        s * (L - 0.1),
        aile.etage * ETAGE + 9.75,
        -19,
        s > 0 ? -Math.PI / 2 : Math.PI / 2,
        0.9,
        IVOIRE,
        CRAMOISI,
      );
    }

    // ---------- Les portes de bronze ----------

    const battant = (sens: 1 | -1): Group => {
      const pivot = new Group();
      pivot.position.set(sens * -DEMI_PORTE, 0, 0.5);
      const g: BufferGeometry[] = [];
      const gOr: BufferGeometry[] = [];
      const lp = DEMI_PORTE;
      g.push(new BoxGeometry(lp, HAUTEUR_PORTE, 0.4).translate(lp / 2, HAUTEUR_PORTE / 2, 0));
      for (let c = 0; c < 2; c++) {
        for (let k = 0; k < 5; k++) {
          const x0 = 0.4 + c * (lp - 0.4) * 0.5;
          const x1 = x0 + (lp - 0.4) * 0.5 - 0.4;
          const y0 = 0.6 + (k * (HAUTEUR_PORTE - 1.2)) / 5;
          const y1 = y0 + (HAUTEUR_PORTE - 1.2) / 5 - 0.45;
          for (const f of [1, -1]) {
            g.push(
              new BoxGeometry(x1 - x0, y1 - y0, 0.16).translate(
                (x0 + x1) / 2,
                (y0 + y1) / 2,
                f * 0.26,
              ),
            );
            gOr.push(
              new BoxGeometry(x1 - x0 + 0.2, 0.1, 0.1).translate((x0 + x1) / 2, y1 + 0.06, f * 0.3),
            );
            gOr.push(
              new BoxGeometry(x1 - x0 + 0.2, 0.1, 0.1).translate((x0 + x1) / 2, y0 - 0.06, f * 0.3),
            );
          }
        }
      }
      gOr.push(new TorusGeometry(0.5, 0.1, 8, 20).translate(lp - 0.8, HAUTEUR_PORTE * 0.45, 0.4));
      const piece = new Group();
      piece.scale.x = sens;
      piece.add(new Mesh(garder(fusionner(g)), bronze), new Mesh(garder(fusionner(gOr)), or));
      pivot.add(piece);
      scene.add(pivot);
      return pivot;
    };
    const porteG = battant(1);
    const porteD = battant(-1);

    // ---------- L'occlusion de contact : une ombre douce au pied de chaque objet ----------

    {
      for (const c of colonnesAuSol) contacts.push({ x: c.x, y: c.y, z: c.z, l: 3, p: 3 });
      for (const e of disposition.expositions.values()) {
        const cote = e.x < 0 ? -1 : 1;
        contacts.push({ x: e.x - cote * 0.2, y: e.etage * ETAGE, z: e.z, l: 2, p: 2 });
      }
      const [t, ctx] = toile(64, 64);
      if (ctx) {
        const g = ctx.createRadialGradient(32, 32, 4, 32, 32, 32);
        g.addColorStop(0, 'rgba(40, 24, 8, 0.55)');
        g.addColorStop(0.5, 'rgba(40, 24, 8, 0.28)');
        g.addColorStop(1, 'rgba(40, 24, 8, 0)');
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, 64, 64);
      }
      const im = new InstancedMesh(
        garder(new PlaneGeometry(1, 1).rotateX(-Math.PI / 2)),
        garder(
          new MeshBasicMaterial({
            map: garder(texture(t)),
            transparent: true,
            depthWrite: false,
            polygonOffset: true,
            polygonOffsetFactor: -2,
            polygonOffsetUnits: -4,
          }),
        ),
        contacts.length,
      );
      const mat = new Matrix4();
      const q = new Quaternion();
      contacts.forEach((c, i) => {
        im.setMatrixAt(
          i,
          mat.compose(new Vector3(c.x, c.y + 0.02, c.z), q, new Vector3(c.l, 1, c.p)),
        );
      });
      im.computeBoundingSphere();
      im.renderOrder = 1;
      scene.add(im);
    }

    // ---------- La fusion : un maillage par matière ----------

    for (const [m, morceaux] of lots) {
      const g = garder(fusionner(morceaux));
      const [su, sv] = echelles.get(m) ?? [0, 0];
      if (su > 0) plaquer(g, su, sv);
      const maille = new Mesh(g, m);
      maille.matrixAutoUpdate = false;
      maille.updateMatrix();
      // Les murs, les sols, les colonnes portent l'ombre ; les parois peintes et les
      // plafonds, collés aux murs et aux dalles, n'y ajoutent rien ; la verrière la laisse passer.
      maille.castShadow = ombres && m !== verriere && m !== paroi && m !== plafond;
      maille.receiveShadow = ombres && m !== verriere;
      scene.add(maille);
    }

    // ---------- Les souvenirs, sur leurs socles ----------

    const traces = new Map<string, Trace>();
    const geoSocle = garder(
      fusionner([
        new BoxGeometry(1.3, 0.2, 1.3).translate(0, 0.1, 0),
        new BoxGeometry(1.0, 0.9, 1.0).translate(0, 0.65, 0),
        new BoxGeometry(1.3, 0.2, 1.3).translate(0, 1.2, 0),
      ]),
    );
    plaquer(geoSocle, 4, 4);
    const geoCadre = garder(
      fusionner([
        new BoxGeometry(0.15, 3.6, 0.2).translate(0, 0, -1.8),
        new BoxGeometry(0.15, 3.6, 0.2).translate(0, 0, 1.8),
        new BoxGeometry(0.15, 0.2, 3.8).translate(0, 1.8, 0),
        new BoxGeometry(0.15, 0.2, 3.8).translate(0, -1.8, 0),
      ]),
    );
    // Un fond bleu nuit, comme une toile tendue : le trait de lumière y brille.
    const fondCadre = garder(new MeshBasicMaterial({ map: garder(texteFondCadre()) }));
    const geoFond = garder(new PlaneGeometry(3.6, 3.4));
    // La lampe de laiton au-dessus de chaque tableau : un bras, une réglette, sa lueur.
    const geoLampe = garder(
      fusionner([
        new BoxGeometry(0.45, 0.06, 0.06).translate(-0.22, 0.12, 0),
        new CylinderGeometry(0.07, 0.07, 1.8, 10).rotateX(Math.PI / 2).translate(-0.45, 0, 0),
      ]),
    );
    const geoLueur = garder(new PlaneGeometry(1.7, 0.06).rotateX(Math.PI / 2));
    const lueurLampe = garder(new MeshBasicMaterial({ color: '#fff1c4' }));
    // Les socles, cadres, fonds et lampes ne bougent jamais : un maillage par matière pour
    // tous les tableaux, au lieu de cinq par tableau.
    const pieces = new Map<Material, BufferGeometry[]>();
    const poser = (m: Material, g: BufferGeometry) => {
      const liste = pieces.get(m) ?? [];
      liste.push(g);
      pieces.set(m, liste);
    };
    for (const s of o.souvenirs) {
      const e = disposition.expositions.get(s.id);
      if (!e || s.trait.length < 2) continue;
      const cote = e.x < 0 ? -1 : 1;
      // Le socle, et derrière, un cadre d'or sur un fond bleu nuit : le trait s'y détache.
      poser(marbre, geoSocle.clone().translate(e.x - cote * 0.2, e.etage * ETAGE, e.z));
      poser(or, geoCadre.clone().translate(cote * (L - 0.15), e.y, e.z));
      poser(
        fondCadre,
        geoFond
          .clone()
          .rotateY(cote < 0 ? Math.PI / 2 : -Math.PI / 2)
          .translate(cote * (L - 0.12), e.y, e.z),
      );
      const tourne = cote < 0 ? Math.PI : 0;
      poser(
        or,
        geoLampe
          .clone()
          .rotateY(tourne)
          .translate(cote * L, e.y + 2.15, e.z),
      );
      poser(
        lueurLampe,
        geoLueur
          .clone()
          .translate(-0.45, -0.075, 0)
          .rotateY(tourne)
          .translate(cote * L, e.y + 2.15, e.z),
      );

      const points = s.trait.map(([x, y, z]) => new Vector3(x, y, z));
      const courbe = new CatmullRomCurve3(points, false, 'centripetal');
      const base = (natureDe(s) === 'archive' ? OR_TRAIT : AZUR).clone();
      const groupe = new Group();
      groupe.position.set(e.x, e.y, e.z);
      groupe.scale.setScalar(1.2);
      groupe.rotation.y = cote < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(groupe);
      const geo = garder(new TubeGeometry(courbe, r.segments, 0.04, r.radiaux, false));
      const tube = new Mesh(
        geo,
        garder(new MeshBasicMaterial({ color: base.clone(), transparent: true, fog: false })),
      );
      groupe.add(tube);
      let aura: Trace['aura'] = null;
      if (r.aura) {
        aura = new Mesh(
          garder(new TubeGeometry(courbe, Math.round(r.segments / 2), 0.11, AURA_RADIAUX, false)),
          garder(
            new MeshBasicMaterial({
              color: base.clone(),
              transparent: true,
              opacity: 0.2,
              depthWrite: false,
              fog: false,
            }),
          ),
        );
        groupe.add(aura);
      }
      const centre = new Vector3();
      for (const p of points) centre.add(p);
      centre.divideScalar(points.length);
      groupe.updateMatrixWorld();
      centre.applyMatrix4(groupe.matrixWorld);
      const partReelle = Math.min(1, Math.max(0, o.parts[s.id] ?? 0));
      traces.set(s.id, {
        id: s.id,
        salle: s.salle,
        groupe,
        tube,
        aura,
        segments: r.segments,
        radiaux: r.radiaux,
        base,
        couleur: base.clone(),
        centre,
        part: reduit ? partReelle : 0,
        partReelle,
        phase: hacher(s.id),
        survol: 0,
        frisson: 0,
        regard: e.regard,
        lacet: e.lacet,
      });
    }
    for (const [m, morceaux] of pieces) {
      const maille = new Mesh(garder(fusionner(morceaux)), m);
      maille.matrixAutoUpdate = false;
      maille.castShadow = ombres && m === marbre;
      maille.receiveShadow = ombres && m !== fondCadre && m !== lueurLampe;
      scene.add(maille);
    }
    const teinter = (t: Trace) => t.couleur.copy(t.base).lerp(REMANENCE, (1 - t.partReelle) * 0.5);
    for (const t of traces.values()) teinter(t);

    // L'onde d'un ravivage : un anneau d'or qui s'élargit au pied du socle.
    const onde = new Mesh(
      garder(new RingGeometry(0.9, 1, 64)),
      garder(
        new MeshBasicMaterial({
          color: '#d9a441',
          transparent: true,
          opacity: 0,
          depthWrite: false,
        }),
      ),
    );
    onde.rotation.x = -Math.PI / 2;
    onde.visible = false;
    scene.add(onde);
    let ondeDebut = -1;

    // ---------- L'état du visiteur ----------

    let dehors = o.dehors === true;
    let portes = dehors ? 0 : 1;
    let portesVoulues = portes;
    const pos: Position = { ...(dehors ? DEPART_DEHORS : DEPART_DEDANS) };
    /** Où le visiteur veut regarder ; la caméra (lacetVu, tangageVu) l'y rejoint en douceur. */
    let lacet = 0;
    let tangage = dehors ? TANGAGE_DEHORS : 0;
    let lacetVu = lacet;
    let tangageVu = tangage;
    /** La vitesse de marche (m/s), qui monte et retombe au lieu de sauter. */
    const vitesse = { x: 0, z: 0 };
    /** Ce qu'il reste à parcourir après la molette ou les boutons + et −. */
    const elan = { x: 0, z: 0 };
    /** La vitesse du tour de tête aux flèches (rad/s), elle aussi amortie. */
    let rotation = 0;
    /** Un saut (coupe, sortie, arrivée) : la caméra y est tout de suite, sans glisser. */
    const caler = () => {
      lacetVu = lacet;
      tangageVu = tangage;
      rotation = 0;
      vitesse.x = vitesse.z = 0;
      elan.x = elan.z = 0;
    };
    let yYeux = pos.y + YEUX;
    let vol: Vol | null = null;
    /** Après « Entrer », quand s'avancer : les portes s'ouvrent d'abord. 0 : rien en attente. */
    let entreeA = 0;
    let fige = false;
    let vise: string | null = null;
    let survolId: string | null = null;
    let salleCourante = o.salle ?? disposition.ailes[0]?.salle ?? '';
    let visibleEcran = true;
    let pret = false;
    let dernier = performance.now();
    const touches = new Set<string>();
    let sale = true;

    const aile = (id: string) => disposition.ailes.find((a) => a.salle === id);

    if (!dehors && o.salle) {
      const a = aile(o.salle);
      if (a) {
        Object.assign(pos, a.arrivee);
        lacet = a.lacet;
        yYeux = pos.y + YEUX;
        caler();
      }
    }

    function voler(vers: Position, lacetFin: number, tangageFin = 0, duree = 1.6): void {
      fige = false;
      sale = true;
      // Toute destination demandée remplace l'avancée vers le vestibule.
      entreeA = 0;
      // Changer d'étage, ou un visiteur qui demande moins d'animations : on y est tout de suite.
      const autreEtage = Math.abs(vers.y - pos.y) > ETAGE / 2;
      if (reduit || autreEtage || duree <= 0) {
        vol = null;
        Object.assign(pos, vers);
        lacet = lacetFin;
        tangage = tangageFin;
        caler();
        yYeux = pos.y + YEUX;
        return;
      }
      const tour = Math.PI * 2;
      const fin = lacet + ((((lacetFin - lacet) % tour) + tour + Math.PI) % tour) - Math.PI;
      vol = {
        de: { ...pos },
        vers: { ...vers },
        lacetDe: lacet,
        lacetVers: fin,
        tangageDe: tangage,
        tangageVers: tangageFin,
        debut: performance.now() / 1000,
        duree,
      };
    }

    function entrerDans(coupe: boolean): void {
      if (!dehors) return;
      dehors = false;
      portesVoulues = 1;
      if (coupe || reduit) {
        portes = 1;
        voler(DEPART_DEDANS, 0, 0, 0);
      } else {
        // Le vol va droit au vestibule. Le long d'une aile ou derrière le fond, il
        // traverserait la façade : on reparaît d'abord en haut des marches, face aux portes.
        const t = pos.z > 0.6 ? pos.z / (pos.z - DEPART_DEDANS.z) : 1;
        const xPorte = pos.x + (DEPART_DEDANS.x - pos.x) * t;
        if (pos.z <= 0.6 || Math.abs(xPorte) > DEMI_PORTE - 1) {
          vol = null;
          Object.assign(pos, { x: 0, y: 0, z: Z_MARCHES - 2 });
          yYeux = pos.y + YEUX;
          lacet = 0;
          tangage = 0;
          caler();
        }
        // Les portes s'ouvrent d'abord ; on s'avance quand elles sont à demi ouvertes.
        entreeA = performance.now() / 1000 + 0.9;
      }
      sale = true;
    }

    /**
     * Le visiteur reprend la main pendant un vol. S'il s'arrête au-dessus du vide (entre deux
     * ailes, le vol traverse l'atrium), il rejoint la destination ; sinon, il pose le pied.
     */
    function interrompreVol(): void {
      if (!vol) return;
      const v = vol;
      vol = null;
      const ici = sol(pos.x, pos.z, pos.y, portes > 0.6);
      if (ici === null) {
        Object.assign(pos, v.vers);
        lacet = v.lacetVers;
        tangage = v.tangageVers;
        caler();
      } else pos.y = ici;
      sale = true;
    }

    // ---------- La visite guidée : un chemin invisible ----------

    /** La visite en cours, telle que la page l'a donnée ; `null` : le visiteur a la main. */
    let guidage: Guidage | null = null;
    /** Le début de la phase, à l'horloge de la scène (secondes). */
    let debutGuidage = 0;
    /** Le chemin de la phase, gardé tant que la phase et le cadrage ne changent pas. */
    let chemin: { cle: string; t: Travelling } | null = null;
    /**
     * L'écart entre la caméra et le chemin quand elle le rejoint (reprise, « Suivant ») :
     * il s'efface en douceur au lieu de sauter.
     */
    let ecart: (Oeil & { debut: number; duree: number }) | null = null;
    const oeilGuide: Oeil = { x: 0, y: 0, z: 0, lacet: 0, tangage: 0 };

    const mene = () => guidage !== null && !guidage.enPause;
    /** Sur un écran large, le cartel occupe la droite : le souvenir se range à gauche. */
    const decalageCadre = () => (l > h * 1.1 ? 0.3 : 0);

    function cheminDe(g: Guidage): Travelling | null {
      const decalage = decalageCadre();
      const cle = `${g.phase}/${g.de}/${g.vers}/${decalage}`;
      if (chemin?.cle === cle) return chemin.t;
      const de = g.de ? (disposition.expositions.get(g.de) ?? null) : null;
      const vers = g.vers ? disposition.expositions.get(g.vers) : undefined;
      let reperes = null;
      if (g.phase === 'trajet' && vers) reperes = cheminVers(de, vers, decalage);
      else if (g.phase === 'approche' && vers) reperes = cheminLecture(vers, decalage);
      else if (g.phase === 'retour' && de) reperes = cheminFin(de, decalage);
      if (!reperes) return null;
      chemin = { cle, t: travelling(reperes) };
      return chemin.t;
    }

    /** Où en est l'œil sur le chemin, l'écart de départ compris. */
    function suivreChemin(g: Guidage, t: number): Oeil | null {
      const c = cheminDe(g);
      if (!c) return null;
      const part = g.duree > 0 ? Math.min(1, ((t - debutGuidage) * 1000) / g.duree) : 1;
      Object.assign(oeilGuide, c.a(part * c.duree));
      if (ecart) {
        const k = Math.min(1, (t - ecart.debut) / ecart.duree);
        const reste = 1 - k * k * (3 - 2 * k);
        if (reste <= 0) ecart = null;
        else {
          oeilGuide.x += ecart.x * reste;
          oeilGuide.y += ecart.y * reste;
          oeilGuide.z += ecart.z * reste;
          oeilGuide.lacet += ecart.lacet * reste;
          oeilGuide.tangage += ecart.tangage * reste;
        }
      }
      return oeilGuide;
    }

    /**
     * Le visiteur reprend la main. Debout sur un sol, il y reste ; suspendu dans l'atrium
     * ou au-dessus du parvis, il rejoint le souvenir visé, ou le parvis, au premier geste
     * (en pause) ou tout de suite (la visite quittée).
     */
    function rendreLaMain(g: Guidage, enPause: boolean): void {
      ecart = null;
      const ici = sol(pos.x, pos.z, pos.y, portes > 0.6);
      if (ici !== null) {
        pos.y = ici;
      } else if (dehors) {
        voler(DEPART_DEHORS, 0, TANGAGE_DEHORS);
      } else {
        const id = g.phase === 'retour' ? g.de : g.vers;
        const e = id ? disposition.expositions.get(id) : undefined;
        if (e) voler(e.regard, e.lacet - decalageCadre(), 0.1);
      }
      if (dehors) {
        // Les portes restent ouvertes : on peut entrer à pied, ou la visite quittée y mène.
        portesVoulues = 1;
        if (!enPause) {
          entrerDans(false);
          rappels.porte(true);
        }
      }
      if (enPause) fige = true;
    }

    // ---------- Le pointeur, le clavier ----------

    let appui: {
      x: number;
      y: number;
      dx: number;
      t: number;
      tire: boolean;
      pose: boolean;
      id: number;
      /** L'appui tenu sur un trait pas encore choisi : il le choisit, puis la pose commence. */
      attente: number;
      choisi: boolean;
    } | null = null;
    const projete = new Vector3();

    function viserAuPointeur(x: number, y: number): string | null {
      if (dehors) return null;
      let meilleur: string | null = null;
      let ecart = 110;
      for (const t of traces.values()) {
        const d = camera.position.distanceTo(t.centre);
        if (d > 22) continue;
        projete.copy(t.centre).project(camera);
        if (projete.z < -1 || projete.z > 1) continue;
        const px = ((projete.x + 1) / 2) * l;
        const py = ((1 - projete.y) / 2) * h;
        const e = Math.hypot(px - x, py - y) * (d / 10);
        if (e < ecart) {
          ecart = e;
          meilleur = t.id;
        }
      }
      return meilleur;
    }

    function changerSurvol(id: string | null): void {
      if (id === survolId) return;
      survolId = id;
      toileGl.style.cursor = id ? 'pointer' : 'grab';
      rappels.survol(id);
      sale = true;
    }

    toileGl.style.cursor = 'grab';
    toileGl.addEventListener(
      'pointerdown',
      (e) => {
        try {
          toileGl.setPointerCapture(e.pointerId);
        } catch {
          // Un pointeur déjà relâché : l'appui se suit sans capture.
        }
        appui = {
          x: e.clientX,
          y: e.clientY,
          dx: 0,
          t: performance.now(),
          tire: false,
          pose: false,
          id: e.pointerId,
          attente: 0,
          choisi: false,
        };
        const ici = viserAuPointeur(e.offsetX, e.offsetY);
        if (ici && ici === vise) {
          appui.pose = true;
          api.poser(true);
        } else if (ici) {
          const a = appui;
          a.attente = window.setTimeout(() => {
            a.attente = 0;
            if (appui !== a || a.tire || a.pose || detruite) return;
            a.choisi = true;
            // La page ouvre la fiche et vise le trait ; l'appui continue en pose.
            rappels.choisir(ici);
            if (vise === ici && api.poser(true) === 0) a.pose = true;
          }, 450);
        }
      },
      { signal },
    );
    toileGl.addEventListener(
      'pointermove',
      (e) => {
        if (appui && appui.id === e.pointerId && !appui.pose) {
          const dx = e.clientX - appui.x;
          const dy = e.clientY - appui.y;
          appui.x = e.clientX;
          appui.y = e.clientY;
          appui.dx += Math.abs(dx) + Math.abs(dy);
          if (appui.dx > 6) {
            if (!appui.tire) {
              rappels.deplacement?.();
              interrompreVol();
            }
            appui.tire = true;
            lacet -= dx * 0.0042;
            tangage = Math.min(1.2, Math.max(-1.2, tangage - dy * 0.0042));
            toileGl.style.cursor = 'grabbing';
            sale = true;
          }
          return;
        }
        if (e.pointerType === 'mouse') changerSurvol(viserAuPointeur(e.offsetX, e.offsetY));
      },
      { signal },
    );
    const lacher = (e: PointerEvent) => {
      if (!appui || appui.id !== e.pointerId) return;
      const a = appui;
      appui = null;
      if (a.attente) window.clearTimeout(a.attente);
      toileGl.style.cursor = survolId ? 'pointer' : 'grab';
      if (e.type !== 'pointerup' && !a.pose) return;
      if (a.pose) {
        if (api.poser(false) >= APPUI_INTERROMPU) rappels.poseInterrompue();
        return;
      }
      if (a.tire || a.choisi) return;
      const ici = viserAuPointeur(e.offsetX, e.offsetY);
      if (ici) rappels.choisir(ici);
      else {
        // Sans fiche ouverte, un clic sur le sol y mène, en marchant.
        const libre = vise === null;
        rappels.fond();
        if (libre) allerAuSol(e.offsetX, e.offsetY);
      }
    };

    /** Le point du sol sous le pointeur, et le chemin jusqu'à lui, pas à pas. */
    const rayon = new Vector3();
    function allerAuSol(x: number, y: number): void {
      rayon
        .set((x / l) * 2 - 1, 1 - (y / h) * 2, 0.5)
        .unproject(camera)
        .sub(camera.position);
      rayon.normalize();
      if (rayon.y > -0.02) return;
      const t = (pos.y - camera.position.y) / rayon.y;
      let cx = camera.position.x + rayon.x * t;
      let cz = camera.position.z + rayon.z * t;
      const loin = Math.hypot(cx - pos.x, cz - pos.z);
      if (loin > PORTEE_CLIC) {
        cx = pos.x + ((cx - pos.x) * PORTEE_CLIC) / loin;
        cz = pos.z + ((cz - pos.z) * PORTEE_CLIC) / loin;
      }
      // On marche vers le point jusqu'à ce qu'un mur, une rambarde ou un vide arrête.
      let p: Position = { ...pos };
      for (let i = 0; i < 220; i++) {
        const dx = cx - p.x;
        const dz = cz - p.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.05) break;
        const k = Math.min(1, 0.4 / d);
        const suivant = marcher(p, p.x + dx * k, p.z + dz * k, portes > 0.6);
        if (Math.hypot(suivant.x - p.x, suivant.z - p.z) < 0.01) break;
        p = suivant;
      }
      const d = Math.hypot(p.x - pos.x, p.z - pos.z);
      if (d < 0.5) return;
      rappels.deplacement?.();
      voler(p, lacet, tangage, Math.min(3, Math.max(0.7, d / 5)));
    }
    toileGl.addEventListener('pointerup', lacher, { signal });
    toileGl.addEventListener('pointercancel', lacher, { signal });
    toileGl.addEventListener('lostpointercapture', lacher, { signal });
    toileGl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        rappels.deplacement?.();
        const px =
          e.deltaMode === 1 ? e.deltaY * 33 : e.deltaMode === 2 ? e.deltaY * 800 : e.deltaY;
        api.zoomer(Math.max(-0.2, Math.min(0.2, px * 0.0012)));
      },
      { signal, passive: false },
    );
    const TOUCHES = new Set([
      'z',
      'w',
      'q',
      'a',
      's',
      'd',
      'arrowup',
      'arrowdown',
      'arrowleft',
      'arrowright',
      'shift',
    ]);
    window.addEventListener(
      'keydown',
      (e) => {
        const cible = e.target instanceof Element ? e.target : null;
        if (e.ctrlKey || e.metaKey || e.altKey) return;
        if (
          cible?.closest(
            'input, select, textarea, [contenteditable], .tiroir, .cartel-scene, .temps, [role="listbox"]',
          )
        )
          return;
        const k = e.key.toLowerCase();
        if (!TOUCHES.has(k)) return;
        if (k.startsWith('arrow')) {
          // Les flèches marchent aussi après un clic sur un bouton du rail ; elles gardent leur
          // rôle dans les listes, les curseurs et les liens, et pour faire défiler une page.
          const surScene =
            !cible ||
            cible === document.body ||
            cible === document.documentElement ||
            cible === toileGl ||
            (cible.tagName === 'BUTTON' && !cible.closest('[role="radiogroup"], [role="tablist"]'));
          if (!surScene) return;
          e.preventDefault();
        }
        touches.add(k);
        if (k !== 'shift') {
          rappels.deplacement?.();
          interrompreVol();
          fige = false;
        }
        sale = true;
      },
      { signal },
    );
    window.addEventListener('keyup', (e) => touches.delete(e.key.toLowerCase()), { signal });
    window.addEventListener('blur', () => touches.clear(), { signal });
    toileGl.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        rappels.perte();
      },
      { signal },
    );
    const redimensionner = () => {
      l = Math.max(1, hote.clientWidth || window.innerWidth);
      h = Math.max(1, hote.clientHeight || window.innerHeight);
      const ratio = Math.min(window.devicePixelRatio || 1, r.ratio, Math.sqrt(r.pixels / (l * h)));
      renderer.setPixelRatio(ratio);
      renderer.setSize(l, h, false);
      camera.aspect = l / h;
      camera.fov = camera.aspect < 0.8 ? 74 : 62;
      camera.updateProjectionMatrix();
      sale = true;
    };
    redimensionner();
    window.addEventListener('resize', redimensionner, { signal });

    // ---------- La pose longue ----------

    let pose: {
      id: string;
      part: number;
      depart: number;
      debut: number;
      phase: 'monte' | 'retour' | 'tenu';
    } | null = null;
    let poseEcrite = '';
    function publierPose(): void {
      const enCours = pose && pose.phase !== 'retour';
      const valeur =
        enCours && pose
          ? Math.min(1, (pose.part - pose.depart) / Math.max(0.01, 1 - pose.depart)).toFixed(2)
          : '';
      if (valeur === poseEcrite) return;
      poseEcrite = valeur;
      if (valeur) document.documentElement.style.setProperty('--pose', valeur);
      else document.documentElement.style.removeProperty('--pose');
    }

    // ---------- La boucle ----------

    let bulleEcrite = '';
    function placerBulle(): void {
      const bulle = elements.bulle;
      if (!bulle) return;
      const t = survolId && survolId !== vise ? traces.get(survolId) : undefined;
      let style = 'hidden';
      if (t) {
        projete.set(t.centre.x, t.centre.y + 1.5, t.centre.z).project(camera);
        if (projete.z > -1 && projete.z < 1) {
          style = `translate3d(${(((projete.x + 1) / 2) * l).toFixed(0)}px, ${(((1 - projete.y) / 2) * h).toFixed(0)}px, 0) translate(-50%, -100%)`;
        }
      }
      if (style === bulleEcrite) return;
      bulleEcrite = style;
      if (style === 'hidden') bulle.style.opacity = '0';
      else {
        bulle.style.transform = style;
        bulle.style.opacity = '1';
      }
    }

    let images = 0;
    let debutMesure = performance.now() + 3000;
    let lenteSignalee = false;

    function animer(dt: number, t: number): boolean {
      let bouge = false;
      // Les portes s'ouvrent quand on s'en approche, du parvis comme du vestibule, et se
      // referment derrière soi. Pendant une entrée par le bouton, elles restent ouvertes.
      if (!vol && !entreeA) {
        const pres = pos.y > -1 && Math.abs(pos.x) < 9 && pos.z > -4.5 && pos.z < 9;
        portesVoulues = pres ? 1 : 0;
        if (reduit) portes = portesVoulues;
      }
      // Les portes.
      if (Math.abs(portes - portesVoulues) > 1e-3) {
        portes +=
          Math.sign(portesVoulues - portes) * Math.min(Math.abs(portesVoulues - portes), dt / 2.2);
        const o2 = portes * portes * (3 - 2 * portes) * 1.35;
        porteG.rotation.y = o2;
        porteD.rotation.y = -o2;
        bouge = true;
      } else {
        porteG.rotation.y = portes * 1.35;
        porteD.rotation.y = -portes * 1.35;
      }
      if (entreeA && t >= entreeA) {
        entreeA = 0;
        if (!dehors) voler(DEPART_DEDANS, 0, 0, 3.2);
      }
      // La visite guidée : l'œil suit son chemin, les portes s'ouvrent devant lui.
      const g = guidage && !guidage.enPause ? guidage : null;
      const oeil = g ? suivreChemin(g, t) : null;
      if (oeil) {
        pos.x = oeil.x;
        pos.z = oeil.z;
        pos.y = oeil.y - YEUX;
        yYeux = oeil.y;
        lacet = oeil.lacet;
        tangage = oeil.tangage;
        if (oeil.z > 0.6) {
          dehors = true;
          // Les battants mettent deux secondes à s'ouvrir : on les ouvre à dix-huit mètres.
          portesVoulues = oeil.z < 18 ? 1 : 0;
        } else if (dehors) {
          dehors = false;
          portesVoulues = 1;
          rappels.porte(true);
        }
        bouge = true;
      }
      // Le vol vers un souvenir, une salle, l'entrée.
      if (vol && !fige) {
        const k = Math.min(1, (t - vol.debut) / vol.duree);
        const e = k * k * (3 - 2 * k);
        pos.x = vol.de.x + (vol.vers.x - vol.de.x) * e;
        pos.z = vol.de.z + (vol.vers.z - vol.de.z) * e;
        pos.y = vol.de.y + (vol.vers.y - vol.de.y) * e;
        lacet = vol.lacetDe + (vol.lacetVers - vol.lacetDe) * e;
        tangage = vol.tangageDe + (vol.tangageVers - vol.tangageDe) * e;
        lacetVu = lacet;
        tangageVu = tangage;
        if (k >= 1) vol = null;
        bouge = true;
      }
      // La marche au clavier : on accélère et on freine, comme un pas qui s'engage.
      const avant =
        (touches.has('z') || touches.has('w') || touches.has('arrowup') ? 1 : 0) -
        (touches.has('s') || touches.has('arrowdown') ? 1 : 0);
      const cote = (touches.has('d') ? 1 : 0) - (touches.has('q') || touches.has('a') ? 1 : 0);
      // ← et → tournent la tête, comme on se retourne : la vitesse monte et retombe.
      const tour = (touches.has('arrowleft') ? 1 : 0) - (touches.has('arrowright') ? 1 : 0);
      const priseTour = reduit ? 1 : 1 - Math.exp(-dt * 10);
      rotation += (tour * ROTATION - rotation) * priseTour;
      if (!tour && Math.abs(rotation) < 0.01) rotation = 0;
      if (rotation) {
        lacet += rotation * dt;
        bouge = true;
      }
      const voulue = { x: 0, z: 0 };
      if (avant || cote) {
        const v = VITESSE * (touches.has('shift') ? 2 : 1);
        const n = Math.hypot(avant, cote);
        const fx = -Math.sin(lacet);
        const fz = -Math.cos(lacet);
        voulue.x = ((fx * avant - fz * cote) / n) * v;
        voulue.z = ((fz * avant + fx * cote) / n) * v;
      }
      const prise = reduit ? 1 : 1 - Math.exp(-dt * 8);
      vitesse.x += (voulue.x - vitesse.x) * prise;
      vitesse.z += (voulue.z - vitesse.z) * prise;
      if (Math.hypot(vitesse.x, vitesse.z) < 0.03 && !avant && !cote) vitesse.x = vitesse.z = 0;
      let mx = vitesse.x * dt;
      let mz = vitesse.z * dt;
      if (elan.x || elan.z) {
        const part = reduit ? 1 : 1 - Math.exp(-dt * 6);
        mx += elan.x * part;
        mz += elan.z * part;
        elan.x *= 1 - part;
        elan.z *= 1 - part;
        if (Math.hypot(elan.x, elan.z) < 0.01) elan.x = elan.z = 0;
      }
      if (mx || mz) {
        avancer(mx, mz, false);
        bouge = true;
      }
      // Le regard rejoint sa cible en douceur : ni à-coups au glisser, ni secousses.
      if (Math.abs(lacet - lacetVu) > 1e-4 || Math.abs(tangage - tangageVu) > 1e-4) {
        const suivi = reduit ? 1 : 1 - Math.exp(-dt * 12);
        lacetVu += (lacet - lacetVu) * suivi;
        tangageVu += (tangage - tangageVu) * suivi;
        bouge = true;
      }
      // Les yeux suivent les pieds, en douceur dans l'escalier.
      const yv = pos.y + YEUX;
      if (Math.abs(yv - yYeux) > 1e-3) {
        yYeux += (yv - yYeux) * (reduit ? 1 : Math.min(1, dt * 10));
        bouge = true;
      }
      camera.position.set(pos.x, yYeux, pos.z);
      camera.rotation.set(tangageVu, lacetVu, 0);

      // Les souvenirs : la pose, le souffle, la part dessinée.
      if (pose) {
        const tr = traces.get(pose.id);
        if (!tr) pose = null;
        else if (pose.phase === 'monte') {
          pose.part = Math.min(1, pose.part + dt / 2.4);
          if (pose.part >= 1) {
            pose.phase = 'tenu';
            rappels.poseFinie(pose.id);
          }
        } else if (pose.phase === 'retour') {
          pose.part += (tr.partReelle - pose.part) * Math.min(1, dt * 5);
          if (Math.abs(pose.part - tr.partReelle) < 0.004) pose = null;
        }
        bouge = true;
      }
      publierPose();
      for (const tr of traces.values()) {
        const d = camera.position.distanceTo(tr.centre);
        const montre = d < 60 && Math.abs(tr.centre.y - yYeux) < ETAGE;
        tr.groupe.visible = montre;
        if (!montre) continue;
        const cible = pose?.id === tr.id ? pose.part : tr.partReelle;
        if (Math.abs(cible - tr.part) > 1e-3) {
          tr.part += (cible - tr.part) * (reduit ? 1 : Math.min(1, dt * 2.2));
          bouge = true;
        }
        const p = Math.max(0.02, Math.min(1, tr.part));
        tr.tube.geometry.setDrawRange(0, Math.max(1, Math.round(p * tr.segments)) * tr.radiaux * 6);
        const ici = tr.id === survolId || tr.id === vise ? 1 : 0;
        const survolAvant = tr.survol;
        tr.survol = reduit ? ici : tr.survol + (ici - tr.survol) * Math.min(1, dt * 7);
        tr.frisson *= Math.exp(-dt * 2.4);
        const souffle = reduit ? 1 : 1 + 0.08 * Math.sin(t * 0.6 + tr.phase * 6.28);
        tr.tube.material.color
          .copy(tr.couleur)
          .multiplyScalar(0.9 + 0.25 * tr.survol + 0.3 * tr.frisson);
        tr.tube.material.opacity = 0.55 + 0.45 * tr.partReelle;
        if (tr.aura) {
          tr.aura.geometry.setDrawRange(
            0,
            Math.max(1, Math.round((p * tr.segments) / 2)) * AURA_RADIAUX * 6,
          );
          tr.aura.material.color.copy(tr.couleur);
          tr.aura.material.opacity =
            (0.12 + 0.12 * tr.survol + 0.3 * tr.frisson) * souffle * (0.4 + 0.6 * tr.partReelle);
        }
        if (tr.frisson > 0.01 || Math.abs(ici - tr.survol) > 0.01) bouge = true;
        else if (tr.survol !== survolAvant) sale = true;
      }
      if (ondeDebut >= 0) {
        const age = t - ondeDebut;
        if (age > 2.4) {
          ondeDebut = -1;
          onde.visible = false;
        } else {
          onde.scale.setScalar(0.5 + age * 5);
          onde.material.opacity = 0.8 * (1 - age / 2.4);
        }
        bouge = true;
      }
      if (!reduit) {
        for (const f of anime) {
          const s = 1 + 0.12 * Math.sin(t * 7 + f.phase) + 0.06 * Math.sin(t * 13 + f.phase * 2);
          f.maille.scale.set(1, s, 1);
        }
        venteTentures.value = t;
        bouge = true;
      }
      voute.position.copy(camera.position);
      placerBulle();
      return bouge;
    }

    /** Un pas, ou plusieurs s'il est long : jamais à travers un mur. */
    function avancer(dx: number, dz: number, interrompre = true): void {
      if (interrompre) interrompreVol();
      const d = Math.hypot(dx, dz);
      const n = Math.max(1, Math.ceil(d / 0.3));
      for (let i = 0; i < n; i++) {
        const p = marcher(pos, pos.x + dx / n, pos.z + dz / n, portes > 0.6);
        Object.assign(pos, p);
      }
      // Passer les portes à pied, dans un sens ou dans l'autre : un pas à la fois, on
      // compare la position à l'état, pas à celle d'avant ce pas. Dedans, c'est sous le
      // toit : le long des ailes ou derrière le fond, on reste dehors.
      if (dehors && pos.z < -1 && Math.abs(pos.x) < DEMI_LARGEUR && pos.z > Z_FOND) {
        dehors = false;
        rappels.porte(true);
      } else if (!dehors && pos.z > 1.5 && pos.y > -1) {
        // Sorti à pied, par les portes ouvertes : on est devant le musée.
        dehors = true;
        vise = null;
        rappels.porte(false);
      }
      sale = true;
    }

    function image(maintenant: number): void {
      raf = 0;
      if (detruite || !visibleEcran) return;
      const dt = Math.min(0.1, (maintenant - dernier) / 1000);
      dernier = maintenant;
      const bouge = animer(dt, maintenant / 1000);
      if (bouge || sale) {
        renderer.render(scene, camera);
        sale = false;
        compter(maintenant);
      }
      raf = requestAnimationFrame(image);
    }

    function compter(maintenant: number): void {
      if (maintenant < debutMesure) return;
      images++;
      const ecoule = maintenant - debutMesure;
      if (ecoule < 4000) return;
      const ips = (images * 1000) / ecoule;
      if (elements.compteur)
        elements.compteur.textContent = `${ips.toFixed(0)} images/s · ${niveau}`;
      if (ips < 14 && !lenteSignalee && !reduit) {
        lenteSignalee = true;
        rappels.mesure(Math.round(ips));
      }
      images = 0;
      debutMesure = maintenant;
    }

    function boucler(): void {
      if (!raf && !detruite && visibleEcran && pret) {
        dernier = performance.now();
        raf = requestAnimationFrame(image);
      }
    }

    function salleDeLaPosition(): string {
      if (Math.abs(pos.x) < X_ATRIUM || pos.z > Z_VESTIBULE) return salleCourante;
      const etage = Math.round(pos.y / ETAGE);
      const cote = pos.x < 0 ? -1 : 1;
      return (
        disposition.ailes.find((a) => a.etage === etage && a.cote === cote)?.salle ?? salleCourante
      );
    }

    // ---------- Ce que la page peut demander ----------

    const api: Scene = {
      parts(parts) {
        for (const t of traces.values()) {
          const v = parts[t.id];
          if (typeof v !== 'number' || !Number.isFinite(v)) continue;
          t.partReelle = Math.min(1, Math.max(0, v));
          teinter(t);
        }
        sale = true;
      },
      viser(id) {
        fige = false;
        if (pose && pose.id !== id && pose.phase === 'monte') pose.phase = 'retour';
        const t = id ? traces.get(id) : undefined;
        const avant = vise ? traces.get(vise) : undefined;
        vise = t ? t.id : null;
        sale = true;
        // La visite guidée mène la caméra : le souvenir s'allume, sans autre déplacement.
        if (mene()) {
          if (t) salleCourante = t.salle;
          return;
        }
        if (!t) {
          // La fiche se ferme : on recule au milieu de la salle, le regard le long de l'aile.
          if (avant && !dehors) {
            const cote = avant.centre.x < 0 ? -1 : 1;
            const x = cote * (X_VITRINES - 11);
            const z = avant.regard.z;
            voler({ x, y: avant.regard.y, z }, lacetVers(x, z, cote * X_VITRINES, z - 16));
          }
          return;
        }
        salleCourante = t.salle;
        if (dehors) entrerDans(true);
        // Sur un écran large, le cartel occupe la droite : le souvenir se range à gauche.
        voler(t.regard, t.lacet - (l > h * 1.1 ? 0.3 : 0), 0.1);
      },
      salle(id) {
        const a = aile(id);
        if (!a) return;
        const changement = id !== salleDeLaPosition();
        salleCourante = id;
        vise = null;
        if (dehors || !changement || mene()) return;
        voler(a.arrivee, a.lacet);
      },
      recadrer() {
        if (mene()) return;
        const a = aile(salleCourante);
        if (a) voler(a.arrivee, a.lacet);
      },
      zoomer(pas) {
        fige = false;
        interrompreVol();
        // Devant les portes, s'approcher fait entrer ; ailleurs autour du musée, on avance.
        if (dehors && pas < 0 && pos.z < 16 && pos.z > 0 && Math.abs(pos.x) < 24) {
          entrerDans(false);
          rappels.porte(true);
          return;
        }
        const d = -pas * 12;
        elan.x += -Math.sin(lacet) * d;
        elan.z += -Math.cos(lacet) * d;
        sale = true;
      },
      allerA(annee) {
        const a = aile(salleCourante);
        if (!a) return;
        if (dehors) {
          entrerDans(true);
          rappels.porte(true);
        }
        const z = a.z(annee);
        voler(
          { x: a.cote * (X_VITRINES - 5.2), y: a.etage * ETAGE, z },
          lacetVers(0, z, a.cote, z),
        );
      },
      voyager(annees) {
        const a = aile(salleCourante);
        if (!a) return;
        if (dehors) {
          entrerDans(true);
          rappels.porte(true);
        }
        avancer(0, (annees * 62) / -40);
      },
      poser(actif) {
        if (!actif) {
          if (pose && pose.phase === 'monte') {
            pose.phase = 'retour';
            return performance.now() - pose.debut;
          }
          return -1;
        }
        if (!vise) return -1;
        if (pose && pose.phase !== 'retour') return -1;
        const t = traces.get(vise);
        if (!t) return -1;
        const depart = Math.min(pose?.part ?? t.part, 0.9);
        pose = { id: t.id, part: depart, depart, debut: performance.now(), phase: 'monte' };
        sale = true;
        boucler();
        return 0;
      },
      finPose(reussie) {
        if (pose?.phase !== 'tenu') return;
        const t = traces.get(pose.id);
        if (reussie && t) {
          t.partReelle = 1;
          t.part = 1;
          teinter(t);
          pose = null;
        } else pose.phase = 'retour';
        sale = true;
      },
      onde(id) {
        const t = traces.get(id);
        if (!t) return;
        sale = true;
        if (reduit) return;
        t.frisson = 1;
        onde.position.set(t.centre.x, Math.floor(t.centre.y / ETAGE) * ETAGE + 0.03, t.centre.z);
        onde.material.color.copy(t.couleur);
        onde.visible = true;
        ondeDebut = performance.now() / 1000;
      },
      zone() {},
      defilement() {},
      figer(actif) {
        fige = actif;
      },
      guider(g) {
        const avant = guidage;
        guidage = g;
        sale = true;
        boucler();
        if (!g || g.enPause) {
          if (avant && !avant.enPause) rendreLaMain(avant, g !== null);
          else if (g) fige = true;
          return;
        }
        fige = false;
        vol = null;
        entreeA = 0;
        vitesse.x = vitesse.z = 0;
        elan.x = elan.z = 0;
        rotation = 0;
        // La même phase, déjà en cours : son horloge continue.
        const memePhase =
          avant !== null &&
          avant.phase === g.phase &&
          avant.de === g.de &&
          avant.vers === g.vers &&
          !avant.enPause;
        if (memePhase) return;
        const maintenant = performance.now() / 1000;
        debutGuidage = maintenant - g.ecoule / 1000;
        ecart = null;
        // Le plan d'ouverture commence dehors, d'une coupe franche, comme au cinéma ; un
        // autre plan qui commence dedans alors qu'on est encore dehors y entre de même.
        // Une Scène tout juste recréée (autre niveau de rendu) se pose de même sur le chemin.
        const ouverture = g.phase === 'trajet' && g.de === null;
        const neuve = avant === null && g.ecoule > 0;
        const coupe = (ouverture && g.ecoule === 0) || (!ouverture && dehors) || neuve;
        const depart = suivreChemin({ ...g }, maintenant);
        if (coupe) {
          const etaitDehors = dehors;
          dehors = depart ? depart.z > 0.6 : ouverture;
          // Les portes, comme si l'on avait suivi le chemin jusqu'ici.
          portes = depart && depart.z > 18 ? 0 : 1;
          if (ouverture && g.ecoule === 0) portes = 0;
          portesVoulues = portes;
          if (etaitDehors && !dehors) rappels.porte(true);
          return;
        }
        // Ailleurs, la caméra rejoint le chemin en douceur, d'où qu'elle parte.
        if (!depart) return;
        const tour = 2 * Math.PI;
        const dl = lacetVu - depart.lacet;
        const e: Oeil = {
          x: pos.x - depart.x,
          y: yYeux - depart.y,
          z: pos.z - depart.z,
          lacet: dl - tour * Math.round(dl / tour),
          tangage: tangageVu - depart.tangage,
        };
        const loin = Math.hypot(e.x, e.y, e.z);
        if (loin < 0.01 && Math.abs(e.lacet) < 0.01) return;
        const duree = Math.min(3, 0.6 + loin / 6 + Math.abs(e.lacet) * 0.4);
        ecart = { ...e, debut: maintenant, duree };
      },
      visible(v) {
        visibleEcran = v;
        if (!v) {
          changerSurvol(null);
          touches.clear();
        }
        sale = true;
        boucler();
      },
      async preparer() {
        // Les photographies d'abord (huit secondes au plus) : pas de murs qui changent à vue.
        await Promise.race([
          Promise.all(chargements),
          new Promise((r) => window.setTimeout(r, 8000)),
        ]);
        if (detruite) return;
        // La sonde du pavement : la salle vue depuis son milieu, une seule fois.
        if (dallageMiroir !== dallage) {
          const pmrem = new PMREMGenerator(renderer);
          const sonde = pmrem.fromScene(scene, 0, 0.3, 450, { size: 256, position: SONDE });
          pmrem.dispose();
          dallageMiroir.envMap = garder(sonde).texture;
          dallageMiroir.needsUpdate = true;
        }
        try {
          await renderer.compileAsync(scene, camera);
        } catch {
          // Les shaders se compileront à la première image.
        }
        if (detruite) return;
        animer(0, performance.now() / 1000);
        renderer.render(scene, camera);
        pret = true;
        // La mesure part d'ici : l'attente des photographies n'est pas de la lenteur.
        images = 0;
        debutMesure = performance.now() + 3000;
        boucler();
      },
      entrer(coupe) {
        fige = false;
        if (!dehors) {
          if (coupe && entreeA) {
            portes = 1;
            voler(DEPART_DEDANS, 0, 0, 0);
          } else if (coupe && vol) {
            Object.assign(pos, vol.vers);
            lacet = vol.lacetVers;
            caler();
            vol = null;
          }
          return;
        }
        entrerDans(coupe);
      },
      sortir() {
        if (dehors) return;
        dehors = true;
        vise = null;
        entreeA = 0;
        portesVoulues = 0;
        if (reduit) portes = 0;
        // Ressortir : on se retrouve sur le parvis, face aux portes qui se referment.
        vol = null;
        Object.assign(pos, DEPART_DEHORS);
        yYeux = pos.y + YEUX;
        lacet = 0;
        tangage = TANGAGE_DEHORS;
        caler();
        sale = true;
      },
      detruire: liberer,
    };

    if (elements.compteur) {
      (window as unknown as { __scene3d?: unknown }).__scene3d = {
        scene,
        renderer,
        camera,
        pos,
        api,
      };
    }
    return api;
  }
}
