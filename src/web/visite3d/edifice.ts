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
  BackSide,
  BoxGeometry,
  type BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  ClampToEdgeWrapping,
  Color,
  CylinderGeometry,
  DirectionalLight,
  DoubleSide,
  ExtrudeGeometry,
  FogExp2,
  Group,
  HemisphereLight,
  InstancedMesh,
  type Material,
  Matrix4,
  Mesh,
  MeshBasicMaterial,
  MeshLambertMaterial,
  MeshStandardMaterial,
  NeutralToneMapping,
  PerspectiveCamera,
  PlaneGeometry,
  PMREMGenerator,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene as SceneThree,
  ShaderMaterial,
  Shape,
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
  COLONNADE,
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
  PASSERELLES,
  type Position,
  colonnes as placesColonnes,
  sol,
  X_ATRIUM,
  X_BALCON,
  X_VITRINES,
  Y_PARVIS,
  YEUX,
  Z_FIN_PARVIS,
  Z_FOND,
  Z_MARCHES,
  Z_PARVIS,
  Z_VESTIBULE,
} from './plan.ts';
import type { OptionsScene, Scene } from './scene.ts';

/** Les souvenirs : or ambré pour les archives, azur pour les rapportés, violet en s'effaçant. */
// Sur le fond bleu nuit des cadres, des teintes claires, qui brillent.
const OR_TRAIT = new Color('#ffbe45');
const AZUR = new Color('#62c0ff');
const REMANENCE = new Color('#a98cf2');
const HAUT = 3 * ETAGE;
/** La hauteur des colonnes du portique. */
const HP = HAUT - 9;
const VITESSE = 4.2;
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
  grand: { ratio: 1.5, pixels: 2.4e6, segments: 160, radiaux: 6, aura: true, decor: true },
  fluide: { ratio: 1, pixels: 1.3e6, segments: 110, radiaux: 5, aura: true, decor: true },
  diorama: { ratio: 0.8, pixels: 0.6e6, segments: 80, radiaux: 4, aura: false, decor: false },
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
const MARBRE_CREME = '#eee0c2';
const SOUBASSEMENT = '#b98f63';
const FOND_CAISSON = '#f7efdd';
const IVOIRE = '#efe3c8';
const CREME = '#f4ead4';
const OCRE = '#c39a5c';
const LAPIS = '#1d4fa6';
const CRAMOISI = '#a8262c';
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

/** Giallo antico : le marbre jaune des colonnes intérieures, veiné de rouille. */
function texteGiallo(k: number): CanvasTexture {
  const [t, ctx] = toileMetres(2, 4, k);
  if (ctx) {
    pave(ctx, '#ecd5a4', 0, 0, 2, 4);
    veines(ctx, 0, 0, 2, 4, 'giallo/rouge', 12, '#b98154', 0.016);
    veines(ctx, 0, 0, 2, 4, 'giallo/clair', 8, '#f8e2b0', 0.03);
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
  pave(ctx, '#f6ecd8', 0.9, 1.7, 4.2, 6.6);
  veines(ctx, 0.9, 1.7, 4.2, 6.6, 'paroi/panneau', 6, '#e2cda6', 0.012);
  filetDore(p, 0.9, 1.7, 4.2, 6.6, 0.04);
  dorer(p, 0, 9.0, 6, 0.1);
  pave(ctx, IVOIRE, 0, 9.1, 6, 1.3);
  rinceau(ctx, 0, 6, 9.75, 0.3, 1.5, OCRE, 0.035);
  dorer(p, 0, 10.4, 6, 0.1);
  pave(ctx, CREME, 0, 10.5, 6, H - 10.5);
  dorer(p, 0, H - 0.08, 6, 0.08);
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
  dorer(p, 0, 0, 6, 6);
  pave(ctx, '#e9d9b8', 0.3, 0.3, 5.4, 5.4);
  pave(ctx, IVOIRE, 0.55, 0.55, 4.9, 4.9);
  pave(ctx, FOND_CAISSON, 0.8, 0.8, 4.4, 4.4);
  filetDore(p, 0.95, 0.95, 4.1, 4.1, 0.04);
  // La rosace : des pétales d'or autour d'un cœur.
  ctx.fillStyle = DORURE;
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

/** Une tenture : un long drap bleu, bordé d'or, un soleil au milieu. */
function texteTenture(teinte: string): CanvasTexture {
  const [t, ctx] = toile(128, 512);
  if (ctx) {
    ctx.fillStyle = teinte;
    ctx.fillRect(0, 0, 128, 512);
    ctx.fillStyle = '#d9a441';
    ctx.fillRect(0, 0, 128, 14);
    ctx.fillRect(10, 0, 6, 470);
    ctx.fillRect(112, 0, 6, 470);
    // La pointe, en bas.
    ctx.clearRect(0, 470, 128, 42);
    ctx.fillStyle = teinte;
    ctx.beginPath();
    ctx.moveTo(0, 470);
    ctx.lineTo(64, 510);
    ctx.lineTo(128, 470);
    ctx.fill();
    ctx.fillStyle = '#ecba50';
    ctx.translate(64, 200);
    for (let k = 0; k < 16; k++) {
      ctx.rotate(Math.PI / 8);
      ctx.fillRect(-3, 20, 6, k % 2 ? 26 : 36);
    }
    ctx.beginPath();
    ctx.arc(0, 0, 18, 0, Math.PI * 2);
    ctx.fill();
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
    vec3 zenith = vec3(0.47, 0.64, 0.86);
    vec3 horizon = vec3(1.0, 0.84, 0.55);
    vec3 c = mix(horizon, zenith, smoothstep(0.0, 0.6, h));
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
  return [fusionner([plinthe, tore, fut]), fusionner([corbeille, abaque])];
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
    scene.fog = new FogExp2(0xf6e8cc, 0.0055);
    // Le plan proche à 30 cm : trois fois plus de précision au loin, et l'on ne colle
    // jamais son nez à un cartel.
    const camera = new PerspectiveCamera(62, l / h, 0.3, 500);
    camera.rotation.order = 'YXZ';

    // ---------- La lumière et les matières ----------

    // Le rendu réaliste : des matières physiques, les reflets d'un environnement calculé
    // ici même (aucun fichier), une exposition neutre qui garde les couleurs. Le diorama,
    // pour les petites machines, garde des matières simples, sans reflets.
    const physique = niveau !== 'diorama';
    renderer.toneMapping = NeutralToneMapping;
    if (physique) {
      const pmrem = new PMREMGenerator(renderer);
      const piece = new RoomEnvironment();
      scene.environment = garder(pmrem.fromScene(piece, 0.04).texture);
      scene.environmentIntensity = 0.55;
      piece.dispose();
      pmrem.dispose();
    }
    // Le sol renvoie une lumière dorée, pas grise : les plafonds et les murs restent chauds.
    const ciel = new HemisphereLight('#fff4e0', '#d9b07a', physique ? 0.8 : 1.0);
    const soleil = new DirectionalLight('#ffe7bd', physique ? 1.3 : 0.85);
    soleil.position.set(-40, 70, 60);
    scene.add(ciel, soleil);

    const voute = new Mesh(
      garder(new SphereGeometry(400, 32, 16)),
      garder(
        new ShaderMaterial({
          uniforms: { soleil: { value: new Vector3(-0.45, 0.42, -0.78).normalize() } },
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
              emissiveIntensity: o.map ? 0.16 : 1,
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
    const giallo = matiere({
      couleur: '#ffffff',
      map: garder(texteGiallo(128 * kp)),
      rugosite: 0.22,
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
    const dallage = dalles(0.42, '#fff6e6', false);
    const pierre = dalles(1, '#fffaf0', true);
    // Les bandes incrustées du pavement : le même marbre, teinté de rouge brun.
    const incrustation = dalles(0.36, '#b4583c', false);
    const paroi = peinte(texteParoi(96 * kp), 6, 0.85);
    const plafond = peinte(textePlafond(128 * kp), 6, 0.8);
    // Les plafonds passent devant le dessous des dalles, quelle que soit la distance.
    plafond.polygonOffset = true;
    plafond.polygonOffsetFactor = -1;
    plafond.polygonOffsetUnits = -2;
    const frise = peinte(texteFrise(128 * kp), 4, 0.7);
    const or = matiere({ couleur: '#e3a93f', rugosite: 0.3, metallique: 1, lueur: '#6a440c' });
    const bronze = matiere({ couleur: '#8f5a2c', rugosite: 0.45, metallique: 1, lueur: '#2a180a' });
    const terre = matiere({ couleur: '#94442c', rugosite: 0.7, metallique: 0, lueur: '#2e1006' });
    const lapis = matiere({ couleur: LAPIS, rugosite: 0.35, metallique: 0, lueur: '#0c2258' });
    const verriere = garder(
      new MeshBasicMaterial({ map: garder(texteVerriere()), fog: false, toneMapped: false }),
    );

    // Chaque matière reçoit ses morceaux ; à la fin, un seul maillage par matière.
    const lots = new Map<Material, BufferGeometry[]>();
    const echelles = new Map<Material, [number, number]>([
      [marbre, [4, 4]],
      [dallage, [5, 5]],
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
    // Le corps de l'édifice : murs de marbre, corniche d'or.
    const E = 1;
    boite(pierre, -L - E, -L, -0.5, HAUT, 0, Z_FOND);
    boite(pierre, L, L + E, -0.5, HAUT, 0, Z_FOND);
    boite(pierre, -L - E, L + E, -0.5, HAUT, Z_FOND, Z_FOND - E);
    boite(pierre, -L, -DEMI_PORTE, -0.5, HAUT, E, 0);
    boite(pierre, DEMI_PORTE, L, -0.5, HAUT, E, 0);
    boite(pierre, -DEMI_PORTE, DEMI_PORTE, HAUTEUR_PORTE, HAUT, E, 0);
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
    couronne(or, HAUT - 0.2, HAUT + 0.6, 0.4);
    // Sous la corniche, tout autour, une frise de lapis à rinceaux d'or.
    // Calée sur la toile (0,8 m) : la frise commence et finit sur un motif entier.
    couronne(frise, HAUT - 1.6, HAUT - 0.8, 0.2);
    boite(marbre, -L - E - 0.2, L + E + 0.2, HAUT + 0.6, HAUT + 1.6, E + 0.2, Z_FOND - E - 0.2);
    // Le toit, sauf au-dessus de l'atrium : la verrière y laisse entrer le ciel.
    boite(marbre, -L, -X_BALCON, HAUT, HAUT + 0.6, 0, Z_FOND);
    boite(marbre, X_BALCON, L, HAUT, HAUT + 0.6, 0, Z_FOND);
    boite(marbre, -X_BALCON, X_BALCON, HAUT, HAUT + 0.6, 0, Z_VESTIBULE);
    panneau(verriere, 'y-', -X_BALCON, X_BALCON, Z_VESTIBULE, Z_FOND, HAUT + 0.3);
    // L'encadrement d'or des portes.
    boite(or, -DEMI_PORTE - 1, -DEMI_PORTE, 0, HAUTEUR_PORTE + 1, E + 0.5, E);
    boite(or, DEMI_PORTE, DEMI_PORTE + 1, 0, HAUTEUR_PORTE + 1, E + 0.5, E);
    boite(or, -DEMI_PORTE - 1.4, DEMI_PORTE + 1.4, HAUTEUR_PORTE, HAUTEUR_PORTE + 1.3, E + 0.6, E);
    // L'entablement du portique, le fronton.
    const XP = 24;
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
      // Le tympan, en retrait : un fond de lapis où brille un soleil d'or.
      const tympan = new Shape();
      tympan.moveTo(-XP + 1.6, 0);
      tympan.lineTo(XP - 1.6, 0);
      tympan.lineTo(0, 7.2);
      tympan.closePath();
      ajouter(
        lapis,
        new ExtrudeGeometry(tympan, { depth: 0.1, bevelEnabled: false }).translate(
          0,
          HP + 2.9,
          ZP1 + 0.6,
        ),
      );
      ajouter(
        or,
        new CylinderGeometry(1.6, 1.6, 0.25, 32)
          .rotateX(Math.PI / 2)
          .translate(0, HP + 5.2, ZP1 + 0.75),
      );
    }

    // ---------- Dedans : sols, plafonds, parois ----------

    boite(dallage, -L, L, -0.6, 0, 0, Z_FOND);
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
        rambardes.push({ long: 'z', c: s * xr, de: zMur, a: zp0, y });
        if (zp1 > Z_FOND + 1) rambardes.push({ long: 'z', c: s * xr, de: zp1, a: Z_FOND, y });
      }
    }
    {
      const y1 = ETAGE;
      const zb = ESCALIER_BAS.zHaut;
      for (const [de, a] of [
        [-xr, ESCALIER_BAS.x0],
        [ESCALIER_BAS.x1, ESCALIER_HAUT.x0],
        [ESCALIER_HAUT.x1, xr],
      ] as const)
        rambardes.push({ long: 'x', c: zb, de, a, y: y1 });
      const y2 = 2 * ETAGE;
      const zh = ESCALIER_HAUT.zHaut;
      rambardes.push({ long: 'x', c: zh + 6, de: -xr, a: xr, y: y2 });
      rambardes.push({ long: 'x', c: zh, de: -xr, a: ESCALIER_HAUT.x0, y: y2 });
      rambardes.push({ long: 'x', c: zh, de: ESCALIER_HAUT.x1, a: xr, y: y2 });
    }
    for (const ra of rambardes) {
      const [a0, a1] = [Math.min(ra.de, ra.a), Math.max(ra.de, ra.a)];
      if (ra.long === 'z') {
        boite(marbre, ra.c - 0.18, ra.c + 0.18, ra.y + 1.0, ra.y + 1.2, a1, a0);
        const vers = Math.sign(ra.c);
        boite(or, ra.c - vers * 0.25, ra.c + vers * 0.22, ra.y - 0.9, ra.y + 0.05, a1, a0);
      } else {
        boite(marbre, a0, a1, ra.y + 1.0, ra.y + 1.2, ra.c - 0.18, ra.c + 0.18);
        boite(or, a0, a1, ra.y - 0.9, ra.y + 0.05, ra.c - 0.22, ra.c + 0.22);
      }
    }
    for (const etage of [1, 2]) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        boite(dallage, s * L, s * X_BALCON, y - 0.6, y, Z_VESTIBULE, Z_FOND);
        panneau(plafond, 'y-', s * L, s * X_BALCON, Z_VESTIBULE, Z_FOND, y - 0.66);
      }
    }
    for (const p of PASSERELLES) {
      const y = p.etage * ETAGE;
      boite(dallage, -X_BALCON, X_BALCON, y - 0.6, y, p.z0, p.z1);
      panneau(plafond, 'y-', -X_BALCON, X_BALCON, p.z0, p.z1, y - 0.66);
    }
    panneau(plafond, 'y-', -L, L, 0, Z_VESTIBULE, HAUT - 0.06);
    for (const s of [-1, 1])
      panneau(plafond, 'y-', s * L, s * X_BALCON, Z_VESTIBULE, Z_FOND, HAUT - 0.06);
    // Les escaliers : vingt marches chacun, et leur limon d'or.
    for (const [esc, y0] of [
      [ESCALIER_BAS, 0],
      [ESCALIER_HAUT, ETAGE],
    ] as const) {
      const n = 20;
      for (let k = 0; k < n; k++) {
        const za = esc.zBas + ((esc.zHaut - esc.zBas) * k) / n;
        const zb = esc.zBas + ((esc.zHaut - esc.zBas) * (k + 1)) / n;
        boite(
          marbre,
          esc.x0,
          esc.x1,
          y0 + ((k + 1) * ETAGE) / n - 0.6,
          y0 + ((k + 1) * ETAGE) / n,
          za,
          zb,
        );
      }
      for (const x of [esc.x0, esc.x1]) {
        const g = new BoxGeometry(0.3, 0.5, Math.hypot(ETAGE, esc.zHaut - esc.zBas));
        const pente = Math.atan2(ETAGE, Math.abs(esc.zHaut - esc.zBas));
        g.rotateX(esc.zHaut < esc.zBas ? pente : -pente).translate(
          x,
          y0 + ETAGE / 2 + 1,
          (esc.zBas + esc.zHaut) / 2,
        );
        ajouter(or, g);
      }
    }
    // Les parois peintes, tout autour, un registre par étage.
    const R = 0.05;
    panneau(paroi, 'x+', 0, Z_FOND, 0, HAUT, -L + R);
    panneau(paroi, 'x-', 0, Z_FOND, 0, HAUT, L - R);
    panneau(paroi, 'z+', -L, L, 0, HAUT, Z_FOND + R);
    panneau(paroi, 'z-', -L, -DEMI_PORTE, 0, HAUT, -R);
    panneau(paroi, 'z-', DEMI_PORTE, L, 0, HAUT, -R);
    panneau(paroi, 'z-', -DEMI_PORTE, DEMI_PORTE, HAUTEUR_PORTE, HAUT, -R);
    // Le mur du vestibule, aux étages : il ferme les ailes du côté de l'entrée.
    for (const s of [-1, 1]) {
      boite(marbre, s * L, s * X_BALCON, ETAGE - 0.6, HAUT, Z_VESTIBULE, zMur);
      panneau(paroi, 'z+', s * L, s * X_BALCON, ETAGE, HAUT, zMur - 0.05);
    }
    // L'entablement au-dessus de chaque colonnade : architrave d'or, frise de lapis, corniche.
    for (let etage = 0; etage < 3; etage++) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        const x0 = s * (X_ATRIUM - 0.8);
        const x1 = s * (X_ATRIUM + 0.8);
        boite(or, x0, x1, y + COLONNADE - 0.14, y + COLONNADE, zMur, Z_FOND);
        boite(frise, x0, x1, y + COLONNADE, y + COLONNADE + 0.8, zMur, Z_FOND);
        boite(
          or,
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
      scene.add(im);
    };
    {
      const [fut, chap] = colonne(HP, 1.25, 24);
      const places: Vector3[] = [];
      for (let k = 0; k < 8; k++) places.push(new Vector3(-21 + k * 6, 0, 6));
      instances(fut, marbre, places);
      instances(chap, or, places);
    }
    {
      // Les colonnes intérieures, de giallo antico : du jaune veiné de rouge, pas du gris.
      const [fut, chap] = colonne(COLONNADE - 0.14, 0.75, niveau === 'diorama' ? 12 : 20);
      const places: Vector3[] = [];
      for (let etage = 0; etage < 3; etage++) {
        for (const c of placesColonnes()) places.push(new Vector3(c.x, etage * ETAGE, c.z));
      }
      instances(fut, giallo, places);
      instances(chap, or, places);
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
        8,
      );
      const places: Vector3[] = [];
      for (const ra of rambardes) {
        const [a0, a1] = [Math.min(ra.de, ra.a), Math.max(ra.de, ra.a)];
        for (let v = a0 + 0.3; v < a1 - 0.1; v += 0.6) {
          places.push(ra.long === 'z' ? new Vector3(ra.c, ra.y, v) : new Vector3(v, ra.y, ra.c));
        }
      }
      instances(g, marbre, places);
    }

    // ---------- Le mobilier et le décor ----------

    const anime: { maille: Mesh; base: number; phase: number }[] = [];
    const flammeMatiere = garder(new MeshBasicMaterial({ color: '#ff9a2e' }));
    const coeurMatiere = garder(new MeshBasicMaterial({ color: '#ffe08a' }));
    const geoFlamme = garder(new CylinderGeometry(0, 0.26, 0.95, 10).translate(0, 0.47, 0));
    const geoCoeur = garder(new CylinderGeometry(0, 0.15, 0.6, 8).translate(0, 0.3, 0));
    /** Un brasero de bronze sur trépied, et sa flamme. */
    const brasero = (x: number, y: number, z: number) => {
      for (let k = 0; k < 3; k++) {
        const a = (k / 3) * Math.PI * 2;
        const g = new CylinderGeometry(0.06, 0.06, 1.5, 6);
        g.rotateZ(0.18)
          .rotateY(a)
          .translate(x + Math.cos(a) * 0.3, y + 0.75, z + Math.sin(a) * 0.3);
        ajouter(bronze, g);
      }
      ajouter(bronze, new CylinderGeometry(0.75, 0.35, 0.45, 16).translate(x, y + 1.6, z));
      ajouter(
        or,
        new TorusGeometry(0.75, 0.06, 6, 20).rotateX(Math.PI / 2).translate(x, y + 1.82, z),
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
    /** Une statue drapée, en marbre, sur un socle de porphyre. */
    const geoStatue = profil(
      [
        [0.62, 0],
        [0.6, 0.3],
        [0.52, 1.4],
        [0.42, 2.4],
        [0.4, 2.9],
        [0.5, 3.15],
        [0.2, 3.35],
        [0.14, 3.45],
        [0, 3.45],
      ],
      14,
    );
    const statue = (x: number, y: number, z: number) => {
      boite(or, x - 0.75, x + 0.75, y, y + 0.15, z - 0.75, z + 0.75);
      boite(terre, x - 0.65, x + 0.65, y + 0.15, y + 1.2, z - 0.65, z + 0.65);
      ajouter(marbre, geoStatue.clone().translate(x, y + 1.2, z));
      ajouter(marbre, new SphereGeometry(0.27, 12, 8).translate(x, y + 1.2 + 3.72, z));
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
      boite(marbre, x - 0.5, x + 0.5, y, y + 0.9, z - 0.5, z + 0.5);
      ajouter(terre, geoAmphore.clone().translate(x, y + 0.9, z));
      ajouter(
        or,
        new TorusGeometry(0.22, 0.04, 6, 16).rotateX(Math.PI / 2).translate(x, y + 2.25, z),
      );
    };
    /** Un banc de marbre, au milieu d'une salle. */
    const banc = (x: number, y: number, z: number) => {
      boite(marbre, x - 0.6, x + 0.6, y + 0.42, y + 0.55, z - 2, z + 2);
      for (const dz of [-1.6, 1.6])
        boite(terre, x - 0.45, x + 0.45, y, y + 0.42, z + dz - 0.2, z + dz + 0.2);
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
    // Dehors, sur le parvis : des braseros en double rang.
    for (let k = 0; k < 4; k++)
      for (const x of [-12, 12]) brasero(x, Y_PARVIS, Z_PARVIS + 6 + k * 10);
    // Le fond de l'atrium : une statue face à l'entrée.
    statue(0, 0, Z_FOND + 6);

    const disposition = disposer(o.souvenirs, o.salles);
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
      for (const z of [-24, -36, -78]) for (const x of [-8.5, 8.5]) statue(x, 0, z);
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
        const xi = s * (X_ATRIUM + 1.6);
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
    cadreAuSol(-X_BALCON + 1.5, X_BALCON - 1.5, ESCALIER_BAS.zHaut - 2, Z_FOND + 1.5, 0);

    // Les tentures qui tombent des balcons : une géométrie, une matière par couleur.
    const geoTenture = garder(new PlaneGeometry(2.6, ETAGE - 1.8));
    const matTentures = new Map<string, MeshLambertMaterial>();
    for (const etage of [1, 2]) {
      const teinte = etage % 2 ? LAPIS : CRAMOISI;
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
        matTentures.set(teinte, m);
      }
      for (const s of [-1, 1]) {
        for (const z of [-27, -37, -57]) {
          const t = new Mesh(geoTenture, m);
          t.position.set(s * (X_BALCON - 0.12), etage * ETAGE - 0.9 - (ETAGE - 1.8) / 2, z);
          t.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
          scene.add(t);
        }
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
      HAUTEUR_PORTE + 4,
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

    // ---------- La fusion : un maillage par matière ----------

    for (const [m, morceaux] of lots) {
      const g = garder(fusionner(morceaux));
      const [su, sv] = echelles.get(m) ?? [0, 0];
      if (su > 0) plaquer(g, su, sv);
      const maille = new Mesh(g, m);
      maille.matrixAutoUpdate = false;
      maille.updateMatrix();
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
    const fondCadre = garder(new MeshBasicMaterial({ color: '#151c36' }));
    const geoFond = garder(new PlaneGeometry(3.6, 3.4));
    for (const s of o.souvenirs) {
      const e = disposition.expositions.get(s.id);
      if (!e || s.trait.length < 2) continue;
      const cote = e.x < 0 ? -1 : 1;
      // Le socle, et derrière, un cadre d'or sur un fond bleu nuit : le trait s'y détache.
      const socle = new Mesh(geoSocle, marbre);
      socle.position.set(e.x - cote * 0.2, e.etage * ETAGE, e.z);
      const cadre = new Mesh(geoCadre, or);
      cadre.position.set(cote * (L - 0.15), e.y, e.z);
      const fond = new Mesh(geoFond, fondCadre);
      fond.position.set(cote * (L - 0.12), e.y, e.z);
      fond.rotation.y = cote < 0 ? Math.PI / 2 : -Math.PI / 2;
      scene.add(socle, cadre, fond);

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
          garder(new TubeGeometry(courbe, Math.round(r.segments / 2), 0.11, 5, false)),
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
    /** Un saut (coupe, sortie, arrivée) : la caméra y est tout de suite, sans glisser. */
    const caler = () => {
      lacetVu = lacet;
      tangageVu = tangage;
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
      if (loin > 40) {
        cx = pos.x + ((cx - pos.x) * 40) / loin;
        cz = pos.z + ((cz - pos.z) * 40) / loin;
      }
      // On marche vers le point jusqu'à ce qu'un mur, une rambarde ou un vide arrête.
      let p: Position = { ...pos };
      for (let i = 0; i < 120; i++) {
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
    const TOUCHES = new Set(['z', 'w', 'q', 'a', 's', 'd', 'arrowup', 'arrowdown', 'shift']);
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
          // Les flèches gardent leur rôle sur les boutons et pour faire défiler la page.
          const surScene =
            !cible ||
            cible === document.body ||
            cible === document.documentElement ||
            cible === toileGl;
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
          tr.aura.geometry.setDrawRange(0, Math.max(1, Math.round((p * tr.segments) / 2)) * 5 * 6);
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
      const etaitDehors = pos.z > 0.6;
      for (let i = 0; i < n; i++) {
        const p = marcher(pos, pos.x + dx / n, pos.z + dz / n, portes > 0.6);
        Object.assign(pos, p);
      }
      if (etaitDehors && pos.z < -1 && dehors) {
        dehors = false;
        rappels.porte(true);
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
        if (dehors || !changement) return;
        voler(a.arrivee, a.lacet);
      },
      recadrer() {
        const a = aile(salleCourante);
        if (a) voler(a.arrivee, a.lacet);
      },
      zoomer(pas) {
        fige = false;
        interrompreVol();
        if (dehors && pas < 0 && pos.z < 16) {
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
