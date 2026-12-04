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
  PerspectiveCamera,
  PlaneGeometry,
  Quaternion,
  RepeatWrapping,
  RingGeometry,
  Scene as SceneThree,
  ShaderMaterial,
  Shape,
  SphereGeometry,
  SRGBColorSpace,
  TorusGeometry,
  TubeGeometry,
  Vector3,
  WebGLRenderer,
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { natureDe } from '../../core/index.ts';
import { hacher } from './disposition.ts';
import { APPUI_INTERROMPU, type NiveauScene } from './niveau.ts';
import {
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
  marcher,
  type Position,
  colonnes as placesColonnes,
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
const OR_TRAIT = new Color('#c27d06');
const AZUR = new Color('#1f7cc4');
const REMANENCE = new Color('#7c4ccf');
const HAUT = 3 * ETAGE;
const VITESSE = 4.2;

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

function veines(ctx: CanvasRenderingContext2D, l: number, h: number, graine: string, n: number) {
  let i = 0;
  const r = () => hacher(`${graine}/${i++}`);
  for (let k = 0; k < n; k++) {
    let x = r() * l;
    let y = r() * h;
    let a = r() * Math.PI * 2;
    ctx.strokeStyle = `rgba(120, 105, 85, ${0.05 + r() * 0.12})`;
    ctx.lineWidth = 0.6 + r() * 2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    for (let p = 0; p < 50; p++) {
      a += (r() - 0.5) * 0.7;
      x += Math.cos(a) * 6;
      y += Math.sin(a) * 6;
      ctx.lineTo(x, y);
    }
    ctx.stroke();
  }
}

/** Marbre blanc veiné : murs extérieurs, colonnes, socles. */
function texteMarbre(): CanvasTexture {
  const [t, ctx] = toile(512, 512);
  if (ctx) {
    ctx.fillStyle = '#f3ede2';
    ctx.fillRect(0, 0, 512, 512);
    veines(ctx, 512, 512, 'marbre', 24);
  }
  return texture(t);
}

/** Le dallage : un damier de marbre blanc et de serpentine verte, cerclé de porphyre. */
function texteDallage(): CanvasTexture {
  const [t, ctx] = toile(512, 512);
  if (ctx) {
    const d = 256;
    for (let i = 0; i < 2; i++) {
      for (let j = 0; j < 2; j++) {
        ctx.fillStyle = (i + j) % 2 ? '#2f5a48' : '#efe7d8';
        ctx.fillRect(i * d, j * d, d, d);
      }
    }
    veines(ctx, 512, 512, 'dallage', 30);
    ctx.fillStyle = '#7a2f25';
    for (const [x, y] of [
      [256, 256],
      [0, 0],
      [512, 0],
      [0, 512],
      [512, 512],
    ] as const) {
      ctx.beginPath();
      ctx.moveTo(x, y - 46);
      ctx.lineTo(x + 46, y);
      ctx.lineTo(x, y + 46);
      ctx.lineTo(x - 46, y);
      ctx.fill();
    }
    ctx.strokeStyle = '#c79a45';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 508, 508);
  }
  return texture(t);
}

/**
 * Un pan de mur intérieur, six mètres de large et un étage de haut : une plinthe de
 * serpentine, un grand panneau de porphyre cerclé de marbre et d'or, une frise jaune.
 */
function texteParoi(): CanvasTexture {
  const [t, ctx] = toile(384, 576);
  if (ctx) {
    const m = 576 / 9;
    const y = (metres: number) => 576 - metres * m;
    ctx.fillStyle = '#efe7d8';
    ctx.fillRect(0, 0, 384, 576);
    ctx.fillStyle = '#2f5a48';
    ctx.fillRect(0, y(1.1), 384, 1.1 * m);
    ctx.fillStyle = '#c79a45';
    ctx.fillRect(0, y(1.2), 384, 0.1 * m);
    // Le panneau de porphyre, et son filet d'or.
    ctx.fillStyle = '#7a2f25';
    ctx.fillRect(32, y(6.9), 320, 5.5 * m);
    ctx.strokeStyle = '#d9a441';
    ctx.lineWidth = 5;
    ctx.strokeRect(46, y(6.75), 292, 5.2 * m);
    // Une frise jaune à denticules, sous le plafond.
    ctx.fillStyle = '#c9a050';
    ctx.fillRect(0, y(8.6), 384, 1.1 * m);
    ctx.fillStyle = '#8a6420';
    for (let x = 6; x < 384; x += 24) ctx.fillRect(x, y(7.7), 12, 0.25 * m);
    veines(ctx, 384, 576, 'paroi', 14);
  }
  return texture(t);
}

/** Les caissons du plafond : bleu nuit, cadres de marbre, rosette d'or. */
function textePlafond(): CanvasTexture {
  const [t, ctx] = toile(256, 256);
  if (ctx) {
    ctx.fillStyle = '#e9dfca';
    ctx.fillRect(0, 0, 256, 256);
    for (const [f, teinte] of [
      [16, '#d2c2a0'],
      [34, '#3f5f9e'],
      [52, '#27427a'],
    ] as const) {
      ctx.fillStyle = teinte;
      ctx.fillRect(f, f, 256 - 2 * f, 256 - 2 * f);
    }
    ctx.fillStyle = '#ecba50';
    for (let k = 0; k < 8; k++) {
      ctx.beginPath();
      const a = (k / 8) * Math.PI * 2;
      ctx.ellipse(128 + Math.cos(a) * 16, 128 + Math.sin(a) * 16, 14, 6, a, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  return texture(t);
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
    scene.fog = new FogExp2(0xf6e8cc, 0.0075);
    const camera = new PerspectiveCamera(62, l / h, 0.1, 500);
    camera.rotation.order = 'YXZ';

    const ciel = new HemisphereLight('#fff6e6', '#9a7a58', 1.15);
    const soleil = new DirectionalLight('#ffe7bd', 1.0);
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
        }),
      ),
    );
    voute.renderOrder = -1;
    scene.add(voute);

    // ---------- Les matières ----------

    const lambert = (couleur: string, map: CanvasTexture | null, emissive = '#000000') =>
      garder(new MeshLambertMaterial({ color: couleur, map, emissive }));
    const marbre = lambert('#ffffff', garder(texteMarbre()), '#1a150e');
    const dallage = lambert('#ffffff', garder(texteDallage()), '#14100a');
    const paroi = lambert('#ffffff', garder(texteParoi()), '#120c08');
    const plafond = lambert('#ffffff', garder(textePlafond()), '#14100a');
    const or = lambert('#e0aa45', null, '#5a3c0c');
    const bronze = lambert('#8a5a26', null, '#22150a');
    const terre = lambert('#b5582f', null, '#2a1208');
    const verriere = garder(new MeshBasicMaterial({ map: garder(texteVerriere()), fog: false }));

    // Chaque matière reçoit ses morceaux ; à la fin, un seul maillage par matière.
    const lots = new Map<Material, BufferGeometry[]>();
    const echelles = new Map<Material, [number, number]>([
      [marbre, [4, 4]],
      [dallage, [4, 4]],
      [paroi, [6, 9]],
      [plafond, [3, 3]],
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
      face: 'x+' | 'x-' | 'z+' | 'z-' | 'y-',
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
      else g.rotateX(Math.PI / 2).translate(ma, c, mb);
      ajouter(m, g);
    };

    const L = DEMI_LARGEUR;
    // ---------- Dehors : le parvis, l'escalier, le portique, la façade ----------

    boite(marbre, -L - 6, L + 6, Y_PARVIS - 3, Y_PARVIS, Z_FIN_PARVIS, Z_PARVIS);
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
    boite(marbre, -L - E, -L, -0.5, HAUT, 0, Z_FOND);
    boite(marbre, L, L + E, -0.5, HAUT, 0, Z_FOND);
    boite(marbre, -L - E, L + E, -0.5, HAUT, Z_FOND, Z_FOND - E);
    boite(marbre, -L, -DEMI_PORTE, -0.5, HAUT, E, 0);
    boite(marbre, DEMI_PORTE, L, -0.5, HAUT, E, 0);
    boite(marbre, -DEMI_PORTE, DEMI_PORTE, HAUTEUR_PORTE, HAUT, E, 0);
    boite(or, -L - E - 0.4, L + E + 0.4, HAUT - 0.2, HAUT + 0.6, E + 0.4, Z_FOND - E - 0.4);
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
    boite(marbre, -XP, XP, 22, 23.4, ZP1, ZP0);
    boite(or, -XP - 0.3, XP + 0.3, 23.4, 23.8, ZP1 + 0.3, ZP0);
    boite(marbre, -XP - 0.6, XP + 0.6, 23.8, 24.6, ZP1 + 0.6, ZP0);
    {
      const forme = new Shape();
      forme.moveTo(-XP - 0.6, 0);
      forme.lineTo(XP + 0.6, 0);
      forme.lineTo(0, 7.5);
      forme.closePath();
      ajouter(
        marbre,
        new ExtrudeGeometry(forme, { depth: ZP1 + 0.6 - ZP0, bevelEnabled: false }).translate(
          0,
          24.6,
          ZP0,
        ),
      );
    }

    // ---------- Dedans : sols, plafonds, parois ----------

    boite(dallage, -L, L, -0.6, 0, 0, Z_FOND);
    for (const etage of [1, 2]) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        boite(dallage, s * L, s * X_BALCON, y - 0.6, y, Z_VESTIBULE, Z_FOND);
        panneau(plafond, 'y-', s * L, s * X_BALCON, Z_VESTIBULE, Z_FOND, y - 0.62);
        // Le bord du balcon, doré.
        boite(or, s * X_BALCON, s * (X_BALCON + 0.25), y - 0.9, y + 0.05, Z_VESTIBULE, Z_FOND);
        // La rambarde : une main courante sur des balustres.
        boite(
          marbre,
          s * (X_BALCON + 0.05),
          s * (X_BALCON + 0.4),
          y + 1.0,
          y + 1.2,
          Z_VESTIBULE,
          Z_FOND,
        );
      }
    }
    boite(dallage, -X_BALCON, X_BALCON, ETAGE - 0.6, ETAGE, ESCALIER_BAS.zHaut, Z_FOND);
    panneau(plafond, 'y-', -X_BALCON, X_BALCON, ESCALIER_BAS.zHaut, Z_FOND, ETAGE - 0.62);
    boite(
      dallage,
      -X_BALCON,
      X_BALCON,
      2 * ETAGE - 0.6,
      2 * ETAGE,
      ESCALIER_HAUT.zHaut + 6,
      ESCALIER_HAUT.zHaut,
    );
    panneau(plafond, 'y-', -L, L, 0, Z_VESTIBULE, HAUT - 0.02);
    for (const s of [-1, 1])
      panneau(plafond, 'y-', s * L, s * X_BALCON, Z_VESTIBULE, Z_FOND, HAUT - 0.02);
    // Les escaliers : seize marches chacun, et leur limon d'or.
    for (const [esc, y0] of [
      [ESCALIER_BAS, 0],
      [ESCALIER_HAUT, ETAGE],
    ] as const) {
      const n = 16;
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
    // Les parois : un pan de porphyre par étage, tout autour.
    const R = 0.05;
    panneau(paroi, 'x+', 0, Z_FOND, 0, HAUT, -L + R);
    panneau(paroi, 'x-', 0, Z_FOND, 0, HAUT, L - R);
    panneau(paroi, 'z+', -L, L, 0, HAUT, Z_FOND + R);
    panneau(paroi, 'z-', -L, -DEMI_PORTE, 0, HAUT, -R);
    panneau(paroi, 'z-', DEMI_PORTE, L, 0, HAUT, -R);
    panneau(paroi, 'z-', -DEMI_PORTE, DEMI_PORTE, HAUTEUR_PORTE, HAUT, -R);
    // Le mur du vestibule, aux étages : il ferme les ailes du côté de l'entrée.
    for (const s of [-1, 1]) {
      boite(marbre, s * L, s * X_BALCON, ETAGE - 0.6, HAUT, Z_VESTIBULE, Z_VESTIBULE - 0.6);
      panneau(paroi, 'z+', s * L, s * X_BALCON, ETAGE, HAUT, Z_VESTIBULE - 0.65);
    }
    // L'entablement au-dessus de chaque colonnade.
    for (let etage = 0; etage < 3; etage++) {
      const y = etage * ETAGE;
      for (const s of [-1, 1]) {
        boite(
          marbre,
          s * (X_ATRIUM - 0.8),
          s * (X_ATRIUM + 0.8),
          y + 7.6,
          y + 8.4,
          Z_VESTIBULE - 0.6,
          Z_FOND,
        );
        boite(
          or,
          s * (X_ATRIUM - 0.9),
          s * (X_ATRIUM + 0.9),
          y + 7.5,
          y + 7.65,
          Z_VESTIBULE - 0.6,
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
      const [fut, chap] = colonne(22, 1.05, 24);
      const places: Vector3[] = [];
      for (let k = 0; k < 8; k++) places.push(new Vector3(-21 + k * 6, 0, 6));
      instances(fut, marbre, places);
      instances(chap, or, places);
    }
    {
      const [fut, chap] = colonne(7.6, 0.6, niveau === 'diorama' ? 12 : 20);
      const places: Vector3[] = [];
      for (let etage = 0; etage < 3; etage++) {
        for (const c of placesColonnes()) places.push(new Vector3(c.x, etage * ETAGE, c.z));
      }
      instances(fut, marbre, places);
      instances(chap, or, places);
    }
    if (r.decor) {
      // Les balustres des balcons.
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
      for (const etage of [1, 2]) {
        for (const s of [-1, 1]) {
          for (let z = Z_VESTIBULE - 0.5; z > Z_FOND; z -= 0.6) {
            places.push(new Vector3(s * (X_BALCON + 0.22), etage * ETAGE, z));
          }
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

    // Les tentures qui tombent des balcons, et le nom de chaque salle.
    const tentures: [string, number, number, number][] = [];
    for (const etage of [1, 2]) {
      for (const s of [-1, 1]) {
        for (const z of [-27, -45, -75])
          tentures.push([etage % 2 ? '#24407a' : '#7a2f25', s, z, etage]);
      }
    }
    const texTentures = new Map<string, CanvasTexture>();
    for (const [teinte, s, z, etage] of tentures) {
      let tex = texTentures.get(teinte);
      if (!tex) {
        tex = garder(texteTenture(teinte));
        texTentures.set(teinte, tex);
      }
      const m = new Mesh(
        garder(new PlaneGeometry(2.2, 8.4)),
        garder(
          new MeshLambertMaterial({
            map: tex,
            transparent: true,
            alphaTest: 0.5,
            side: DoubleSide,
          }),
        ),
      );
      m.position.set(s * (X_BALCON + 0.3), etage * ETAGE - 4.4, z);
      m.rotation.y = s > 0 ? -Math.PI / 2 : Math.PI / 2;
      scene.add(m);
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
    plaque('RÉMANENCE', 0, 22.7, ZP1 + 0.02, 0, 1.15, '#24407a', '#ecba50');
    plaque('MVSÉE · DES · RÉVSSITES · DE · L’HVMANITÉ', 0, 18.5, E + 0.02, 0, 0.9, null, '#9a6a14');
    for (const aile of disposition.ailes) {
      const salle = o.salles.find((x) => x.id === aile.salle);
      if (!salle) continue;
      const y = aile.etage * ETAGE + 8;
      const s = aile.cote;
      // Sur l'entablement, côté atrium : on lit le nom de la salle depuis les balcons d'en face.
      plaque(
        salle.nom.toUpperCase(),
        s * (X_ATRIUM - 0.82),
        y,
        -42,
        s > 0 ? -Math.PI / 2 : Math.PI / 2,
        0.62,
        '#24407a',
        '#ecba50',
      );
      // Et dans la salle, à l'entrée.
      plaque(
        salle.nom.toUpperCase(),
        s * (L - 0.1),
        aile.etage * ETAGE + 6.2,
        -19,
        s > 0 ? -Math.PI / 2 : Math.PI / 2,
        0.75,
        '#efe7d8',
        '#7a2f25',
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
    const fondCadre = garder(new MeshBasicMaterial({ color: '#f6efe0' }));
    const geoFond = garder(new PlaneGeometry(3.6, 3.4));
    for (const s of o.souvenirs) {
      const e = disposition.expositions.get(s.id);
      if (!e || s.trait.length < 2) continue;
      const cote = e.x < 0 ? -1 : 1;
      // Le socle, et derrière, un cadre d'or sur un fond clair : le trait s'y détache.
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
    let lacet = 0;
    let tangage = dehors ? 0.13 : 0;
    let yYeux = pos.y + YEUX;
    let vol: Vol | null = null;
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
      }
    }

    function voler(vers: Position, lacetFin: number, tangageFin = 0, duree = 1.6): void {
      fige = false;
      sale = true;
      // Changer d'étage, ou un visiteur qui demande moins d'animations : on y est tout de suite.
      const autreEtage = Math.abs(vers.y - pos.y) > ETAGE / 2;
      if (reduit || autreEtage || duree <= 0) {
        vol = null;
        Object.assign(pos, vers);
        lacet = lacetFin;
        tangage = tangageFin;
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
        window.setTimeout(() => {
          if (!detruite && !dehors) voler(DEPART_DEDANS, 0, 0, 3.2);
        }, 900);
      }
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
        toileGl.setPointerCapture(e.pointerId);
        appui = {
          x: e.clientX,
          y: e.clientY,
          dx: 0,
          t: performance.now(),
          tire: false,
          pose: false,
          id: e.pointerId,
        };
        const ici = viserAuPointeur(e.offsetX, e.offsetY);
        if (ici && ici === vise) {
          appui.pose = true;
          api.poser(true);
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
            appui.tire = true;
            vol = null;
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
      toileGl.style.cursor = survolId ? 'pointer' : 'grab';
      if (a.pose) {
        if (api.poser(false) >= APPUI_INTERROMPU) rappels.poseInterrompue();
        return;
      }
      if (a.tire) return;
      const ici = viserAuPointeur(e.offsetX, e.offsetY);
      if (ici) rappels.choisir(ici);
      else rappels.fond();
    };
    toileGl.addEventListener('pointerup', lacher, { signal });
    toileGl.addEventListener('pointercancel', lacher, { signal });
    toileGl.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        api.zoomer(Math.sign(e.deltaY) * 0.15);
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
        if (k.startsWith('arrow')) e.preventDefault();
        touches.add(k);
        if (k !== 'shift') {
          vol = null;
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
      // Le vol vers un souvenir, une salle, l'entrée.
      if (vol && !fige) {
        const k = Math.min(1, (t - vol.debut) / vol.duree);
        const e = k * k * (3 - 2 * k);
        pos.x = vol.de.x + (vol.vers.x - vol.de.x) * e;
        pos.z = vol.de.z + (vol.vers.z - vol.de.z) * e;
        pos.y = vol.de.y + (vol.vers.y - vol.de.y) * e;
        lacet = vol.lacetDe + (vol.lacetVers - vol.lacetDe) * e;
        tangage = vol.tangageDe + (vol.tangageVers - vol.tangageDe) * e;
        if (k >= 1) vol = null;
        bouge = true;
      }
      // La marche au clavier.
      const avant =
        (touches.has('z') || touches.has('w') || touches.has('arrowup') ? 1 : 0) -
        (touches.has('s') || touches.has('arrowdown') ? 1 : 0);
      const cote = (touches.has('d') ? 1 : 0) - (touches.has('q') || touches.has('a') ? 1 : 0);
      if (avant || cote) {
        const v = VITESSE * (touches.has('shift') ? 2 : 1) * dt;
        const n = Math.hypot(avant, cote);
        const fx = -Math.sin(lacet);
        const fz = -Math.cos(lacet);
        const dx = ((fx * avant - fz * cote) / n) * v;
        const dz = ((fz * avant + fx * cote) / n) * v;
        avancer(dx, dz);
        bouge = true;
      }
      // Les yeux suivent les pieds, en douceur dans l'escalier.
      const yv = pos.y + YEUX;
      if (Math.abs(yv - yYeux) > 1e-3) {
        yYeux += (yv - yYeux) * (reduit ? 1 : Math.min(1, dt * 10));
        bouge = true;
      }
      camera.position.set(pos.x, yYeux, pos.z);
      camera.rotation.set(tangage, lacet, 0);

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
        tr.survol += (ici - tr.survol) * Math.min(1, dt * 7);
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
        if (tr.frisson > 0.01 || tr.survol > 0.01) bouge = true;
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
    function avancer(dx: number, dz: number): void {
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
        vise = t ? t.id : null;
        sale = true;
        if (!t) return;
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
        vol = null;
        if (dehors && pas < 0 && pos.z < 16) {
          entrerDans(false);
          rappels.porte(true);
          return;
        }
        const d = -pas * 12;
        avancer(-Math.sin(lacet) * d, -Math.cos(lacet) * d);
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
        t.frisson = 1;
        sale = true;
        if (reduit) return;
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
        try {
          await renderer.compileAsync(scene, camera);
        } catch {
          // Les shaders se compileront à la première image.
        }
        if (detruite) return;
        animer(0, performance.now() / 1000);
        renderer.render(scene, camera);
        pret = true;
        boucler();
      },
      entrer(coupe) {
        fige = false;
        if (!dehors) {
          if (coupe && vol) {
            Object.assign(pos, vol.vers);
            lacet = vol.lacetVers;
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
        portesVoulues = 0;
        if (reduit) portes = 0;
        // Ressortir : on se retrouve sur le parvis, face aux portes qui se referment.
        vol = null;
        Object.assign(pos, DEPART_DEHORS);
        yYeux = pos.y + YEUX;
        lacet = 0;
        tangage = 0.13;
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
