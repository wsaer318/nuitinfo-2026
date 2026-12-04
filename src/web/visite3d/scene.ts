/**
 * La scène du seuil : tous les souvenirs en traits de lumière, dans le noir.
 *
 * Ce module est chargé à la demande (`import('./scene.ts')`) : three.js n'entre
 * jamais dans le lot initial. Il ne connaît pas React : il reçoit une bulle à
 * placer et rend compte par des rappels.
 *
 * Une salle à la fois est au premier plan, en pleine lumière ; celles de
 * derrière restent en veilleuse, celles de devant s'effacent.
 *
 * Le halo n'est pas un post-traitement plein écran : des tubes larges sont
 * rendus dans une image de faible définition (moitié ou quart), floutée, puis
 * ajoutée par-dessus. C'est ce qui garde trente images par seconde et plus sur
 * un processeur graphique intégré.
 *
 * Unités : un trait du cœur tient dans un cube de côté 2 ; il est réduit à
 * ECHELLE dans la scène. Le sol est le plan y = 0.
 */
import {
  AdditiveBlending,
  BackSide,
  BoxGeometry,
  BufferAttribute,
  BufferGeometry,
  CanvasTexture,
  CatmullRomCurve3,
  Color,
  DoubleSide,
  EdgesGeometry,
  FogExp2,
  Group,
  HalfFloatType,
  Line,
  LinearFilter,
  LineBasicMaterial,
  LineSegments,
  type Material,
  Mesh,
  MeshBasicMaterial,
  OrthographicCamera,
  PerspectiveCamera,
  PlaneGeometry,
  Points,
  PointsMaterial,
  Raycaster,
  RingGeometry,
  Scene as SceneThree,
  ShaderMaterial,
  SphereGeometry,
  type Texture,
  TubeGeometry,
  UnsignedByteType,
  Vector2,
  Vector3,
  Vector4,
  WebGLRenderer,
  WebGLRenderTarget,
} from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { OutputPass } from 'three/examples/jsm/postprocessing/OutputPass.js';
import { Pass } from 'three/examples/jsm/postprocessing/Pass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { natureDe, type Salle, type Souvenir } from '../../core/index.ts';
import { flottantes, type Grain, galaxie, reglagesAmbiance } from './ambiance.ts';
import {
  APOTHEME,
  anglesFaces,
  type DepartPorte,
  ENTREE,
  entree as etatEntree,
  sortie as etatSortie,
  faceEntree,
  HAUTEUR_MUR,
  HAUTEUR_PORTE,
  LARGEUR_PORTE,
  LONGUEUR_FACE,
  RAYON_SOMMET,
} from './batiment.ts';
import {
  borner,
  course,
  distanceSure,
  faceAuRegard,
  glisser,
  plongee,
  raccourcir,
  recul,
  TANGAGE_MAX,
  TANGAGE_MIN,
  ZOOM_MAX,
  ZOOM_MIN,
} from './cadrage.ts';
import {
  type Allee,
  abscisse,
  DEMI_CHEMIN,
  DEMI_LARGEUR,
  disposer,
  FIN_GALERIE,
  hacher,
  MILIEU_GALERIE,
  type Place,
  RAYON_HALL,
  versMonde,
} from './disposition.ts';
import { APPUI_INTERROMPU, type NiveauScene } from './niveau.ts';

export interface ElementsScene {
  /** La bulle qui suit le trait survolé. */
  bulle: HTMLElement | null;
  /** Le compteur d'images (`?mesure=1`), ou `null`. */
  compteur: HTMLElement | null;
  /** L'anneau de progression qui suit le pointeur pendant l'appui maintenu. */
  anneau: HTMLElement | null;
}

export interface RappelsScene {
  survol(id: string | null): void;
  choisir(id: string): void;
  /** Le trait est complet : c'est au visiteur que revient l'appel au musée. */
  poseFinie(id: string): void;
  /** Dernier recours : même à la plus basse définition, les images restent lentes. */
  mesure(images: number): void;
  /** Le contexte graphique est perdu. */
  perte(): void;
  /** Un clic sur le fond, hors de tout trait. */
  fond(): void;
  /** L'appui a été relâché avant que le trait ne soit redessiné jusqu'au bout. */
  poseInterrompue(): void;
  /** La scène est entrée d'elle-même : approche de la caméra, ou une demande de l'intérieur. */
  porte(dedans: boolean): void;
  /** Le visiteur marche ou tourne la tête de lui-même : la visite guidée se met en pause. */
  deplacement?(): void;
}

export interface OptionsScene {
  hote: HTMLElement;
  niveau: NiveauScene;
  souvenirs: readonly Souvenir[];
  salles: readonly Salle[];
  /** Netteté de chaque souvenir, de 0 à 1. */
  parts: Readonly<Record<string, number>>;
  mouvementReduit: boolean;
  /** La salle au premier plan d'abord. */
  salle: string | null;
  /** Commencer devant le musée, dehors. */
  dehors?: boolean;
  elements: ElementsScene;
  rappels: RappelsScene;
}

/**
 * Où en est la visite guidée, pour que la caméra suive son chemin (travelling.ts) :
 * - `trajet` : de `de` (absent : depuis le dehors) jusqu'à `vers` ;
 * - `approche` : on s'approche de `vers`, le temps du cartel ;
 * - `retour` : on quitte `de`, le dernier souvenir.
 */
export interface Guidage {
  phase: 'trajet' | 'approche' | 'retour';
  de: string | null;
  vers: string | null;
  /** Le temps déjà passé dans la phase, et sa durée, en millisecondes. */
  ecoule: number;
  duree: number;
  /** En pause, la caméra reste où elle est et le visiteur reprend la main. */
  enPause: boolean;
}

export interface Scene {
  parts(parts: Readonly<Record<string, number>>): void;
  /**
   * La visite guidée mène la caméra le long de son chemin, sans saut ; `null` rend la main.
   * Tant qu'elle la mène, une salle ou un souvenir demandés ne déplacent plus la caméra.
   */
  guider(guidage: Guidage | null): void;
  /** Glisse la caméra jusqu'à un souvenir, ou revient à sa salle. */
  viser(id: string | null): void;
  /** Met une salle au premier plan. */
  salle(id: string): void;
  /** Revient au cadrage de la salle : sans rotation ni voyage dans le temps. */
  recadrer(): void;
  /** S'approche (pas négatif) ou recule (pas positif). */
  zoomer(pas: number): void;
  /** Mène la caméra à une année de la salle courante. */
  allerA(annee: number): void;
  /** Voyage le long du temps de la salle, en années (négatif : vers 2006). */
  voyager(annees: number): void;
  /**
   * Commence ou relâche la pose longue sur le souvenir visé. Au relâcher d'une pose
   * inachevée, rend la durée de l'appui en millisecondes ; sinon −1.
   */
  poser(actif: boolean): number;
  /** Réponse du musée après une pose complète. */
  finPose(reussie: boolean): void;
  /** Le souvenir vient d'être ravivé : une onde part de lui. */
  onde(id: string): void;
  /** La bande de l'écran, en pixels, où poser le musée (le texte occupe le reste). */
  zone(haut: number, bas: number): void;
  /** Défilement de la page, en hauteurs d'écran. */
  defilement(p: number): void;
  /**
   * Fige la caméra là où elle est (la pause de la visite guidée), ou la laisse repartir
   * vers sa cible. Le moindre geste du visiteur, ou une autre demande de la page, la libère.
   */
  figer(actif: boolean): void;
  /** La scène est-elle à l'écran ? Sinon le rendu s'arrête. */
  visible(v: boolean): void;
  /** Compile les shaders et rend une première image, avant que la scène ne se montre. */
  preparer(): Promise<void>;
  /**
   * Entre dans le musée : les portes s'ouvrent et la caméra les franchit, ou, en coupe
   * directe (`coupe`, ou moins d'animations), on se retrouve dedans. Déjà entré, `coupe`
   * rend la caméra à l'intérieur si elle franchissait encore la porte.
   */
  entrer(coupe: boolean): void;
  /** Ressort devant le musée ; les portes se referment. */
  sortir(): void;
  detruire(): void;
}

const FOND = 0x05070f;
/** Le ciel : l'horizon, bleu de nuit ; le zénith, violet ; sous l'horizon, presque noir. */
const CIEL_HORIZON = new Color('#0e1838');
const CIEL_ZENITH = new Color('#1c0f3a');
const CIEL_DESSOUS = new Color('#04050c');
/** Le sol : une encre bleue, que le brouillard fond dans l'horizon. */
const SOL = 0x060a1a;
const LUEUR = new Color('#ffd166');
const AURORE = new Color('#5ce1e6');
const REMANENCE = new Color('#b79cff');
const BLANC = new Color('#fff6e0');

const ECHELLE = 1.2;
const RAYON_TUBE = 0.028;
const RAYON_HALO = 0.05;
const SEGMENTS: Record<NiveauScene, number> = { grand: 180, fluide: 140, diorama: 120 };
const RADIAUX: Record<NiveauScene, number> = { grand: 6, fluide: 5, diorama: 5 };
const RADIAUX_HALO = 5;
/** Définition du halo : une image de 1/2 ou 1/4 de côté. */
const DIVISEUR_HALO: Record<NiveauScene, number> = { grand: 2, fluide: 2, diorama: 4 };
const FORCE_HALO: Record<NiveauScene, number> = { grand: 2.6, fluide: 2.3, diorama: 1.9 };
const N_ECLATS = 16;
const N_ETINCELLES = 120;
/** Plafond dur de pixels rendus, quel que soit l'écran. */
const PIXELS_MAX: Record<NiveauScene, number> = { grand: 1.2e6, fluide: 0.9e6, diorama: 0.6e6 };
/** La définition interne, en part de la taille CSS : elle démarre bas et s'adapte. */
const DEFINITION_DEPART = 0.55;
const DEFINITION_MIN = 0.45;
/** Écart médian entre deux images, en millisecondes : on monte en dessous, on descend au-dessus. */
const ECART_MONTER = 18;
const ECART_DESCENDRE = 22;
/** Une image de plus de 30 ms est une image sautée ; trois dans une fenêtre, c'est trop. */
const ECART_SAUTE = 30;
const SAUTEES_MAX = 3;
/** Fenêtres bonnes de suite avant de monter d'un cran, et avant de retenir la définition. */
const BONNES_POUR_MONTER = 4;
const TENUES_POUR_RETENIR = 6;
const PAS_MONTEE = 0.05;
/** Une définition qui vient d'échouer n'est pas retentée avant une minute. */
const ATTENTE_ECHEC = 60_000;
const CLE_DEFINITION = 'remanence.definition.';

/** La dernière définition qui a tenu sur cet appareil, pour ce niveau. */
function lireDefinition(niveau: NiveauScene): number | null {
  try {
    const v = Number(localStorage.getItem(CLE_DEFINITION + niveau));
    return Number.isFinite(v) && v >= DEFINITION_MIN && v <= 2 ? v : null;
  } catch {
    return null;
  }
}

function retenirDefinition(niveau: NiveauScene, valeur: number): void {
  try {
    localStorage.setItem(CLE_DEFINITION + niveau, valeur.toFixed(3));
  } catch {
    // Stockage refusé : on repartira du départ par défaut.
  }
}
const N_ANNEAUX = 3;
const PART_MIN = 0.02;
const FOV = 40;
const FOV_PORTRAIT = 52;
/** Une année le long d'une allée, en unités de scène. */
const UNITE_ANNEE = (2 * DEMI_LARGEUR) / 40;

function limiter(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

/** Part du chemin à parcourir pendant `dt` pour un amortissement de raideur `k`. */
function amortir(k: number, dt: number): number {
  return 1 - Math.exp(-k * dt);
}

/** Une tache ronde et douce, dessinée à la volée : ni image, ni fichier. */
function texteRonde(): CanvasTexture {
  const toile = document.createElement('canvas');
  toile.width = 64;
  toile.height = 64;
  const ctx = toile.getContext('2d');
  if (ctx) {
    const degrade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    degrade.addColorStop(0, 'rgba(255,255,255,1)');
    degrade.addColorStop(0.3, 'rgba(255,255,255,0.5)');
    degrade.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = degrade;
    ctx.fillRect(0, 0, 64, 64);
  }
  return new CanvasTexture(toile);
}

const SERIF = '"Iowan Old Style", "Palatino Linotype", Palatino, Georgia, serif';
const CHASSE_FIXE = 'ui-monospace, "Cascadia Code", Consolas, monospace';

/** Un mot gravé au sol, dessiné à la volée. Rend la texture et le rapport largeur / hauteur. */
function texteGrave(
  texte: string,
  police: string,
  espacement = 0,
): { texture: CanvasTexture; rapport: number } {
  const hauteur = 96;
  const toile = document.createElement('canvas');
  const ctx = toile.getContext('2d');
  const fonte = `500 ${Math.round(hauteur * 0.62)}px ${police}`;
  let largeur = hauteur * texte.length * 0.6;
  if (ctx) {
    ctx.font = fonte;
    largeur = ctx.measureText(texte).width + espacement * texte.length + hauteur * 0.4;
  }
  toile.width = Math.ceil(largeur);
  toile.height = hauteur;
  if (ctx) {
    ctx.font = fonte;
    ctx.fillStyle = '#ffffff';
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'left';
    if ('letterSpacing' in ctx) ctx.letterSpacing = `${espacement}px`;
    ctx.fillText(texte, hauteur * 0.2, hauteur * 0.54);
  }
  const texture = new CanvasTexture(toile);
  texture.anisotropy = 4;
  return { texture, rapport: toile.width / toile.height };
}

const SOMMET_PLEIN_ECRAN = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

/** Flou gaussien sur neuf points, dans une direction : deux passes font un flou rond. */
const FRAGMENT_FLOU = /* glsl */ `
  uniform sampler2D carte;
  uniform vec2 pas;
  varying vec2 vUv;
  void main() {
    vec4 s = texture2D(carte, vUv) * 0.227027;
    s += (texture2D(carte, vUv + pas * 1.3846) + texture2D(carte, vUv - pas * 1.3846)) * 0.3162162;
    s += (texture2D(carte, vUv + pas * 3.2308) + texture2D(carte, vUv - pas * 3.2308)) * 0.0702703;
    gl_FragColor = s;
  }
`;

const FRAGMENT_AJOUT = /* glsl */ `
  uniform sampler2D carte;
  uniform float force;
  varying vec2 vUv;
  void main() {
    // La courbe resserre le halo : les traînes pâles s'éteignent, le pied reste vif.
    vec3 c = texture2D(carte, vUv).rgb;
    gl_FragColor = vec4(pow(max(c, vec3(0.0)), vec3(1.45)) * force, 1.0);
    #include <colorspace_fragment>
  }
`;

/** Bruit de valeur en trois dimensions, et sa somme d'octaves : de quoi peindre des nuages. */
const BRUIT = /* glsl */ `
  float h3(vec3 p) {
    p = fract(p * 0.3183099 + 0.1);
    p *= 17.0;
    return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
  }
  float bruit(vec3 x) {
    vec3 i = floor(x);
    vec3 f = fract(x);
    f = f * f * (3.0 - 2.0 * f);
    return mix(
      mix(mix(h3(i), h3(i + vec3(1, 0, 0)), f.x), mix(h3(i + vec3(0, 1, 0)), h3(i + vec3(1, 1, 0)), f.x), f.y),
      mix(mix(h3(i + vec3(0, 0, 1)), h3(i + vec3(1, 0, 1)), f.x), mix(h3(i + vec3(0, 1, 1)), h3(i + vec3(1, 1, 1)), f.x), f.y),
      f.z);
  }
  float fbm(vec3 p) {
    float s = 0.0;
    float a = 0.5;
    for (int i = 0; i < 6; i++) {
      s += a * bruit(p);
      p = p * 2.03 + vec3(1.7, 9.2, 3.1);
      a *= 0.5;
    }
    return s;
  }
`;

/**
 * La nébuleuse, peinte une seule fois dans une image équirectangulaire. Le bruit est tiré
 * de la direction sur la sphère : l'image n'a pas de couture.
 */
const FRAGMENT_NEBULEUSE = /* glsl */ `
  varying vec2 vUv;
  ${BRUIT}
  void main() {
    float lon = (vUv.x - 0.5) * 6.2831853;
    float lat = (vUv.y - 0.5) * 3.1415926;
    vec3 d = vec3(cos(lat) * cos(lon), sin(lat), cos(lat) * sin(lon));
    float n1 = fbm(d * 1.8 + 3.0);
    float n2 = fbm(d * 3.6 + 11.0);
    float n3 = fbm(d * 7.0 + 5.0);
    // Une bande pâle en travers du ciel, comme une voie lactée.
    // pow() est indéfini sur une base négative : on élève au carré à la main.
    float travers = dot(d, normalize(vec3(0.35, 0.62, -0.7))) / 0.3;
    float bande = exp(-travers * travers);
    float nuage = smoothstep(0.42, 0.85, n1);
    vec3 c = vec3(0.16, 0.05, 0.30) * nuage * nuage * 0.9;
    c += vec3(0.03, 0.10, 0.26) * smoothstep(0.45, 0.9, n2) * 0.8;
    float rose = smoothstep(0.5, 0.9, n1 * n2 * 1.6);
    c += vec3(0.28, 0.06, 0.22) * rose * rose * 0.7;
    c += vec3(0.18, 0.17, 0.24) * bande * (0.25 + 0.75 * smoothstep(0.35, 0.8, n3)) * 0.55;
    // Des voiles sombres qui découpent les nuages.
    c *= 0.55 + 0.45 * smoothstep(0.3, 0.6, n3);
    gl_FragColor = vec4(c, 1.0);
  }
`;

const SOMMET_CIEL = /* glsl */ `
  varying vec3 vDir;
  void main() {
    vDir = position;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

/** Le ciel : un dégradé de nuit bleutée vers le violet du zénith, et la nébuleuse par-dessus. */
const FRAGMENT_CIEL = /* glsl */ `
  uniform sampler2D nebuleuse;
  uniform vec3 horizon;
  uniform vec3 zenith;
  uniform vec3 dessous;
  uniform float force;
  varying vec3 vDir;
  void main() {
    vec3 d = normalize(vDir);
    float h = d.y;
    vec3 c = h > 0.0
      ? mix(horizon, zenith, smoothstep(0.0, 0.9, h))
      : mix(horizon, dessous, smoothstep(0.0, 0.3, -h));
    vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(clamp(d.y, -1.0, 1.0)) / 3.1415926 + 0.5);
    c += texture2D(nebuleuse, uv).rgb * force * smoothstep(-0.2, 0.25, h);
    gl_FragColor = vec4(c, 1.0);
    #include <colorspace_fragment>
  }
`;

const SOMMET_ETOILES = /* glsl */ `
  attribute vec3 teinte;
  attribute float taille;
  attribute float phase;
  uniform float temps;
  uniform float ratio;
  varying vec3 vTeinte;
  void main() {
    float scintille = 0.72 + 0.28 * sin(temps * (0.6 + phase * 2.0) + phase * 40.0);
    // Près de l'horizon, la brume éteint les étoiles.
    float hauteur = smoothstep(-0.05, 0.35, normalize(position).y);
    vTeinte = teinte * scintille * (0.25 + 0.75 * hauteur);
    gl_PointSize = taille * ratio;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const FRAGMENT_POINT = /* glsl */ `
  varying vec3 vTeinte;
  void main() {
    float r = length(gl_PointCoord - 0.5) * 2.0;
    float a = 1.0 - smoothstep(0.0, 1.0, r);
    gl_FragColor = vec4(vTeinte, a * a);
    #include <colorspace_fragment>
  }
`;

/** Nombre d'ondes de ravivage que la poussière suit à la fois. */
const N_ONDES_POUSSIERE = 3;

/**
 * La poussière : chaque grain dérive lentement autour de sa place ; une onde de ravivage
 * l'éclaire au passage, et près du souvenir ravivé, l'attire puis le relâche.
 */
const SOMMET_POUSSIERE = /* glsl */ `
  attribute float temps;
  attribute float eclat;
  attribute float taille;
  attribute float phase;
  uniform float horloge;
  uniform float derive;
  uniform float echelle;
  uniform float brume;
  uniform float lumiere;
  uniform vec3 or;
  uniform vec3 cyan;
  uniform vec4 ondes[${N_ONDES_POUSSIERE}];
  varying vec3 vTeinte;
  void main() {
    vec3 p = position;
    float ph = phase * 6.2831853;
    p += derive * vec3(
      sin(horloge * 0.21 + ph * 3.0),
      0.6 * sin(horloge * 0.17 + ph * 5.0),
      cos(horloge * 0.19 + ph * 7.0));
    float reveil = 0.0;
    for (int i = 0; i < ${N_ONDES_POUSSIERE}; i++) {
      vec4 o = ondes[i];
      if (o.w <= 0.0) continue;
      vec2 ecart = p.xz - o.xy;
      float d = length(ecart);
      // L'anneau qui s'éloigne, à la vitesse de l'onde au sol.
      float front = (d - o.z * 8.0) / 1.4;
      float anneau = exp(-front * front) * o.w;
      // Près du souvenir : la poussière s'approche et s'élève, puis repart.
      float pres = exp(-d * d / 18.0) * o.w;
      float aller = sin(min(o.z, 3.1415926));
      p.xz -= ecart * pres * 0.4 * aller;
      p.y += pres * 0.7 * aller;
      reveil += anneau + pres * 0.9;
    }
    vec4 vue = modelViewMatrix * vec4(p, 1.0);
    float distance = max(0.5, -vue.z);
    float scintille = 0.75 + 0.25 * sin(horloge * (0.8 + phase * 1.7) + ph * 11.0);
    float epaisseur = brume * distance;
    float voile = exp(-epaisseur * epaisseur);
    vec3 c = mix(or, cyan, smoothstep(0.35, 0.65, temps));
    c = mix(c, vec3(1.0, 0.97, 0.9), clamp(reveil * 0.4, 0.0, 0.6));
    vTeinte = c * eclat * scintille * voile * lumiere * (1.0 + reveil * 2.5);
    gl_PointSize = echelle * taille * (1.0 + reveil * 0.6) / distance;
    gl_Position = projectionMatrix * vue;
  }
`;

interface Trace {
  id: string;
  salle: string;
  rangAllee: number;
  place: Place;
  courbe: CatmullRomCurve3;
  groupe: Group;
  tube: Mesh<TubeGeometry, MeshBasicMaterial>;
  debut: Mesh<SphereGeometry, MeshBasicMaterial>;
  segments: number;
  groupeHalo: Group;
  halo: Mesh<TubeGeometry, MeshBasicMaterial>;
  segmentsHalo: number;
  reflet: Group | null;
  matiereReflet: MeshBasicMaterial | null;
  flaque: Mesh<PlaneGeometry, MeshBasicMaterial>;
  /** Le socle de verre sombre, et le liseré de lumière qui borde son plateau. */
  socle: Group;
  lisere: LineBasicMaterial;
  /** Orientation de la galerie du souvenir. */
  angle: number;
  eclats: Points<BufferGeometry, PointsMaterial>;
  eclatsDirections: Float32Array;
  eclatsBase: Float32Array;
  eclatsRelatif: Float32Array;
  partEclats: number;
  base: Color;
  couleur: Color;
  /** Points du trait dans la scène, pour viser au pointeur. */
  pointsMonde: Vector3[];
  centre: Vector3;
  /** Part affichée, et part tenue par la mémoire commune. */
  part: number;
  partReelle: number;
  phase: number;
  retard: number;
  survol: number;
  frisson: number;
  /** De 0 (éteint) à 1 (pleine lumière), selon la salle au premier plan et le souvenir visé. */
  presence: number;
  /** Rotation vers le pointeur, en radians. */
  tourne: number;
}

interface Pose {
  id: string;
  part: number;
  depart: number;
  /** Quand l'appui a commencé (performance.now) : un appui lâché tôt se mesure en durée. */
  debut: number;
  vitesse: number;
  phase: 'monte' | 'retour' | 'tenu';
}

interface Anneau {
  maille: Mesh<RingGeometry, MeshBasicMaterial>;
  actif: boolean;
  debut: number;
  origine: Vector3;
  touches: Set<string>;
}

interface Camera {
  cible: Vector3;
  distance: number;
  tangage: number;
  lacet: number;
  decalage: number;
}

export function creerScene(o: OptionsScene): Scene {
  const { hote, niveau, elements, rappels } = o;
  const reduit = o.mouvementReduit;
  const grand = niveau === 'grand';
  const diorama = niveau === 'diorama';
  // Pour les essais (`?mesure=1&couper=halo,bloom,flottant,ciel,galaxie,poussiere,trainee,reflets,aa,adapte`) : retirer un
  // élément à la fois pour en lire le coût.
  const couper = new Set(
    elements.compteur
      ? (new URLSearchParams(window.location.search).get('couper') ?? '').split(',')
      : [],
  );

  // Le premier geste risqué : sans WebGL 2, three.js lève une erreur ici, avant
  // que rien ne soit ajouté à la page.
  const renderer = new WebGLRenderer({
    antialias: !diorama && !couper.has('aa'),
    powerPreference: grand ? 'high-performance' : 'default',
  });
  const toile = renderer.domElement;
  const ecoute = new AbortController();
  const { signal } = ecoute;
  const jetables: { dispose(): void }[] = [];
  function garder<T extends { dispose(): void }>(objet: T): T {
    jetables.push(objet);
    return objet;
  }

  let toileTrainee: HTMLCanvasElement | null = null;
  let detruite = false;
  let perdu = false;
  let raf = 0;
  let minuteriePose = 0;

  function liberer(): void {
    if (detruite) return;
    detruite = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    window.clearTimeout(minuteriePose);
    ecoute.abort();
    for (const objet of jetables) objet.dispose();
    renderer.dispose();
    if (!perdu) renderer.forceContextLoss();
    toile.remove();
    toileTrainee?.remove();
    elements.bulle?.style.setProperty('opacity', '0');
    document.documentElement.style.removeProperty('--pose');
    const fenetre = window as unknown as { __scene3d?: unknown };
    if (fenetre.__scene3d) fenetre.__scene3d = undefined;
  }

  try {
    return monter();
  } catch (erreur) {
    liberer();
    throw erreur;
  }

  function monter(): Scene {
    const dimensions = () => ({
      l: Math.max(1, hote.clientWidth || window.innerWidth),
      h: Math.max(1, hote.clientHeight || window.innerHeight),
    });
    let { l, h } = dimensions();
    // Le plus fin que l'on s'autorise ; la définition réelle s'adapte en continu en dessous.
    const ratioMax = Math.min(window.devicePixelRatio || 1, grand ? 1.25 : 1);
    let definition = couper.has('adapte')
      ? ratioMax
      : Math.min(ratioMax, lireDefinition(niveau) ?? DEFINITION_DEPART);
    let ratio = 1;

    function ratioPermis(): number {
      const plafond = Math.sqrt(PIXELS_MAX[niveau] / Math.max(1, l * h));
      return Math.max(0.25, Math.min(definition, ratioMax, plafond));
    }

    renderer.setPixelRatio(ratioPermis());
    renderer.setSize(l, h, false);
    renderer.setClearColor(FOND, 1);
    toile.className = 'scene__toile';
    toile.setAttribute('aria-hidden', 'true');
    hote.appendChild(toile);

    const ambiance = reglagesAmbiance(niveau, reduit);
    const scene = new SceneThree();
    // Le ciel couvre le fond ; le brouillard prend la couleur de l'horizon pour s'y fondre.
    const brouillard = new FogExp2(CIEL_HORIZON.getHex(), 0.025);
    scene.fog = brouillard;
    const sceneHalo = new SceneThree();
    sceneHalo.fog = brouillard;
    const camera = new PerspectiveCamera(FOV, l / h, 0.1, 200);

    // ---------- Le halo, en faible définition ----------

    const optionsCible = { minFilter: LinearFilter, magFilter: LinearFilter, depthBuffer: false };
    const cibleHalo = garder(new WebGLRenderTarget(1, 1, optionsCible));
    const cibleFlou = garder(new WebGLRenderTarget(1, 1, optionsCible));
    const geoPleinEcran = garder(new PlaneGeometry(2, 2));
    const cameraPlate = new OrthographicCamera(-1, 1, 1, -1, 0, 1);
    const carteFlou: { value: Texture | null } = { value: null };
    const pasFlou = { value: new Vector2() };
    const flou = garder(
      new ShaderMaterial({
        uniforms: { carte: carteFlou, pas: pasFlou },
        vertexShader: SOMMET_PLEIN_ECRAN,
        fragmentShader: FRAGMENT_FLOU,
        depthTest: false,
        depthWrite: false,
      }),
    );
    const ajout = garder(
      new ShaderMaterial({
        uniforms: {
          carte: { value: cibleHalo.texture },
          // Avec le bloom, le halo des traits n'a plus à porter seul la lueur.
          force: { value: FORCE_HALO[niveau] * (ambiance.bloom && !couper.has('bloom') ? 0.7 : 1) },
        },
        vertexShader: SOMMET_PLEIN_ECRAN,
        fragmentShader: FRAGMENT_AJOUT,
        blending: AdditiveBlending,
        transparent: true,
        depthTest: false,
        depthWrite: false,
      }),
    );
    const quad = new Mesh(geoPleinEcran, flou);
    quad.frustumCulled = false;
    const scenePlate = new SceneThree();
    scenePlate.add(quad);

    function rendreHalo(cible: WebGLRenderTarget | null): void {
      renderer.setClearColor(0x000000, 1);
      renderer.setRenderTarget(cibleHalo);
      renderer.clear();
      renderer.render(sceneHalo, camera);
      const passes = grand ? 2 : 1;
      quad.material = flou;
      for (let i = 0; i < passes; i++) {
        const etale = 1 + i * 0.5;
        carteFlou.value = cibleHalo.texture;
        pasFlou.value.set(etale / cibleHalo.width, 0);
        renderer.setRenderTarget(cibleFlou);
        renderer.render(scenePlate, cameraPlate);
        carteFlou.value = cibleFlou.texture;
        pasFlou.value.set(0, etale / cibleHalo.height);
        renderer.setRenderTarget(cibleHalo);
        renderer.render(scenePlate, cameraPlate);
      }
      renderer.setRenderTarget(cible);
      renderer.setClearColor(FOND, 1);
    }

    const sansHalo = couper.has('halo');
    /** La scène et son halo de traits, dans une image (le bloom la reprend) ou à l'écran. */
    function dessiner(cible: WebGLRenderTarget | null): void {
      if (!sansHalo) rendreHalo(cible);
      renderer.setRenderTarget(cible);
      renderer.render(scene, camera);
      if (sansHalo) return;
      quad.material = ajout;
      renderer.autoClear = false;
      renderer.render(scenePlate, cameraPlate);
      renderer.autoClear = true;
    }

    // ---------- Le bloom : tout ce qui brille rayonne (grand spectacle et fluide) ----------

    // Le bloom et la nébuleuse travaillent en demi-flottants. Rendre dans une telle image est
    // une option de la carte graphique, et l'anticrénelage dessus aussi : on vérifie avant.
    // three.js 0.187 ne démarre qu'en WebGL 2 (voir niveau.ts).
    const gl = renderer.getContext() as WebGL2RenderingContext;
    // `couper=flottant` simule une carte sans images flottantes, pour essayer le repli.
    const flottant =
      !couper.has('flottant') &&
      (renderer.extensions.has('EXT_color_buffer_float') ||
        renderer.extensions.has('EXT_color_buffer_half_float'));

    /** La carte accepte-t-elle de dessiner dans cette image ? */
    function cibleComplete(cible: WebGLRenderTarget): boolean {
      try {
        renderer.setRenderTarget(cible);
        let complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        // Avec l'anticrénelage, l'image est ensuite résolue dans une seconde : elle aussi.
        const resolution = (
          renderer.properties.get(cible) as { __webglFramebuffer?: WebGLFramebuffer }
        ).__webglFramebuffer;
        if (complete && cible.samples > 0 && resolution) {
          gl.bindFramebuffer(gl.FRAMEBUFFER, resolution);
          complete = gl.checkFramebufferStatus(gl.FRAMEBUFFER) === gl.FRAMEBUFFER_COMPLETE;
        }
        return complete;
      } catch {
        return false;
      } finally {
        renderer.setRenderTarget(null);
      }
    }

    /** Le plus d'échantillons d'anticrénelage permis en demi-flottant, sans dépasser `voulu`. */
    function echantillonsPermis(voulu: number): number {
      if (voulu <= 0) return 0;
      try {
        const permis = gl.getInternalformatParameter(gl.RENDERBUFFER, gl.RGBA16F, gl.SAMPLES);
        for (const n of (permis as Int32Array | null) ?? []) if (n <= voulu) return n;
      } catch {
        // Question refusée : pas d'anticrénelage.
      }
      return 0;
    }

    /** L'image de la scène pour le bloom : avec anticrénelage si possible, sinon sans, sinon rien. */
    function cibleBloom(): WebGLRenderTarget | null {
      if (!flottant) return null;
      const voulu = couper.has('aa') ? 0 : grand ? 4 : 2;
      for (const samples of new Set([echantillonsPermis(voulu), 0])) {
        const essai = new WebGLRenderTarget(1, 1, { type: HalfFloatType, samples });
        if (cibleComplete(essai)) return essai;
        essai.dispose();
      }
      return null;
    }

    const reglesBloom = couper.has('bloom') ? null : ambiance.bloom;
    let composeur: EffectComposer | null = null;
    // Sans image flottante complète, pas de bloom : la scène se rend comme en diorama.
    const cibleScene = reglesBloom ? cibleBloom() : null;
    if (reglesBloom && cibleScene) {
      // L'image de la scène garde l'anticrénelage : les traits fins ne doivent pas scintiller.
      composeur = garder(new EffectComposer(renderer, cibleScene));
      const passeScene = new Pass();
      passeScene.needsSwap = false;
      passeScene.render = (_renderer, _ecriture, lecture) => dessiner(lecture);
      composeur.addPass(passeScene);
      const bloom = garder(
        new UnrealBloomPass(
          new Vector2(1, 1),
          reglesBloom.force,
          reglesBloom.rayon,
          reglesBloom.seuil,
        ),
      );
      // En « fluide », le flou travaille sur une image encore plus petite : moins de pixels.
      const diviseur = reglesBloom.diviseur;
      if (diviseur > 1) {
        const tailler = bloom.setSize.bind(bloom);
        bloom.setSize = (largeur, hauteur) =>
          tailler(Math.max(2, largeur / diviseur), Math.max(2, hauteur / diviseur));
      }
      // three 0.187 oublie ce matériau en libérant le bloom.
      garder({ dispose: () => bloom.materialHighPassFilter.dispose() });
      composeur.addPass(bloom);
      composeur.addPass(garder(new OutputPass()));
    }

    function rendre(): void {
      if (composeur) composeur.render();
      else dessiner(null);
    }

    const ronde = garder(texteRonde());

    // ---------- Le ciel : dégradé, nébuleuse et étoiles, rien de chargé ----------

    const sansCiel = couper.has('ciel');
    // La nébuleuse est peinte une fois, sur le processeur graphique, dans une image.
    // En demi-flottant contre les aplats en escalier ; en octets si la carte ne le permet pas.
    const nouvelleNebuleuse = (type: typeof HalfFloatType | typeof UnsignedByteType) =>
      new WebGLRenderTarget(diorama ? 512 : 1024, diorama ? 256 : 512, {
        type,
        minFilter: LinearFilter,
        magFilter: LinearFilter,
        depthBuffer: false,
      });
    let essaiNebuleuse: WebGLRenderTarget | null = flottant
      ? nouvelleNebuleuse(HalfFloatType)
      : null;
    if (essaiNebuleuse && !cibleComplete(essaiNebuleuse)) {
      essaiNebuleuse.dispose();
      essaiNebuleuse = null;
    }
    const cibleNebuleuse = garder(essaiNebuleuse ?? nouvelleNebuleuse(UnsignedByteType));
    if (!sansCiel) {
      const peintre = new ShaderMaterial({
        vertexShader: SOMMET_PLEIN_ECRAN,
        fragmentShader: FRAGMENT_NEBULEUSE,
        depthTest: false,
        depthWrite: false,
      });
      quad.material = peintre;
      renderer.setRenderTarget(cibleNebuleuse);
      renderer.render(scenePlate, cameraPlate);
      renderer.setRenderTarget(null);
      quad.material = flou;
      peintre.dispose();
    }
    const ciel = new Mesh(
      garder(new SphereGeometry(150, 48, 24)),
      garder(
        new ShaderMaterial({
          uniforms: {
            nebuleuse: { value: cibleNebuleuse.texture },
            horizon: { value: CIEL_HORIZON.clone() },
            zenith: { value: CIEL_ZENITH.clone() },
            dessous: { value: CIEL_DESSOUS.clone() },
            force: { value: sansCiel ? 0 : 1 },
          },
          vertexShader: SOMMET_CIEL,
          fragmentShader: FRAGMENT_CIEL,
          side: BackSide,
          depthWrite: false,
          fog: false,
        }),
      ),
    );
    ciel.renderOrder = -10;
    ciel.frustumCulled = false;
    ciel.name = 'ciel';
    scene.add(ciel);

    const nEtoiles = sansCiel ? 0 : ambiance.etoiles;
    const uEtoiles = { temps: { value: 0 }, ratio: { value: 1 } };
    const matiereEtoiles = garder(
      new ShaderMaterial({
        uniforms: uEtoiles,
        vertexShader: SOMMET_ETOILES,
        fragmentShader: FRAGMENT_POINT,
        transparent: true,
        blending: AdditiveBlending,
        depthWrite: false,
        fog: false,
      }),
    );
    const etoiles = new Points(garder(new BufferGeometry()), matiereEtoiles);
    {
      const positions = new Float32Array(nEtoiles * 3);
      const teintes = new Float32Array(nEtoiles * 3);
      const tailles = new Float32Array(nEtoiles);
      const phases = new Float32Array(nEtoiles);
      const froide = new Color('#bcd2ff');
      const chaude = new Color('#ffd9a0');
      const c = new Color();
      for (let i = 0; i < nEtoiles; i++) {
        const alea = (k: number) => hacher(`etoile/${i}/${k}`);
        // Une direction au hasard, surtout au-dessus de l'horizon : c'est là qu'on regarde.
        const y = 1 - 2 * alea(1);
        const hauteur = y < -0.15 ? -y * 0.6 : y;
        const a = alea(2) * Math.PI * 2;
        const rayon = Math.sqrt(Math.max(0, 1 - hauteur * hauteur));
        positions[i * 3] = Math.cos(a) * rayon * 140;
        positions[i * 3 + 1] = hauteur * 140;
        positions[i * 3 + 2] = Math.sin(a) * rayon * 140;
        // Beaucoup d'étoiles pâles, quelques-unes vives.
        const vive = alea(3) ** 7;
        c.copy(froide).lerp(chaude, alea(4)).lerp(BLANC, 0.4);
        const force = 0.12 + 0.9 * vive;
        teintes[i * 3] = c.r * force;
        teintes[i * 3 + 1] = c.g * force;
        teintes[i * 3 + 2] = c.b * force;
        tailles[i] = 1.2 + 2.6 * vive;
        phases[i] = alea(5);
      }
      etoiles.geometry.setAttribute('position', new BufferAttribute(positions, 3));
      etoiles.geometry.setAttribute('teinte', new BufferAttribute(teintes, 3));
      etoiles.geometry.setAttribute('taille', new BufferAttribute(tailles, 1));
      etoiles.geometry.setAttribute('phase', new BufferAttribute(phases, 1));
    }
    etoiles.renderOrder = -9;
    etoiles.frustumCulled = false;
    etoiles.visible = nEtoiles > 0;
    etoiles.name = 'etoiles';
    scene.add(etoiles);
    const dispo = disposer(o.souvenirs, o.salles);
    const rangs = new Map(dispo.allees.map((a) => [a.salle, a.rang]));

    // ---------- Le sol, qui reflète ----------

    const geoPlan = garder(new PlaneGeometry(1, 1));
    const sol = new Mesh(
      garder(new PlaneGeometry(160, 160)),
      garder(
        new MeshBasicMaterial({
          color: SOL,
          transparent: true,
          opacity: diorama ? 0.94 : 0.8,
          depthWrite: false,
        }),
      ),
    );
    sol.rotation.x = -Math.PI / 2;
    sol.renderOrder = 1;
    sol.name = 'sol';
    scene.add(sol);

    // Une ligne de temps au sol pour chaque allée : l'or vire au cyan en 2026.
    const geoLigne = garder(new BufferGeometry());
    {
      const n = 32;
      const positions = new Float32Array((n + 1) * 3);
      const couleurs = new Float32Array((n + 1) * 3);
      const c = new Color();
      for (let i = 0; i <= n; i++) {
        const f = i / n;
        positions[i * 3] = -DEMI_LARGEUR + f * 2 * DEMI_LARGEUR;
        const bascule = limiter((f - 0.42) / 0.16, 0, 1);
        // Les bouts s'éteignent : la ligne n'a pas de bord net.
        const bords = Math.min(1, f * 6, (1 - f) * 6);
        c.copy(LUEUR)
          .lerp(AURORE, bascule)
          .multiplyScalar(0.6 * bords);
        couleurs[i * 3] = c.r;
        couleurs[i * 3 + 1] = c.g;
        couleurs[i * 3 + 2] = c.b;
      }
      geoLigne.setAttribute('position', new BufferAttribute(positions, 3));
      geoLigne.setAttribute('color', new BufferAttribute(couleurs, 3));
    }
    // ---------- Le bâtiment : le hall et ses six galeries ----------

    /** Ce qui s'allume avec une galerie : chaque matière et sa pleine opacité. */
    interface Galerie {
      allee: Allee;
      batiment: Group;
      matieres: { matiere: { opacity: number }; pleine: number }[];
      /** Les arches s'effacent quand la caméra passe tout près : elles ne bouchent pas la vue. */
      arches: { matiere: MeshBasicMaterial; pleine: number; piliers: Vector3[] }[];
    }
    const galeries = new Map<string, Galerie>();
    const alleeDe = (salle: string): Allee | undefined =>
      dispo.allees.find((a) => a.salle === salle);

    const additif = (couleur: Color, opacite = 0) =>
      garder(
        new MeshBasicMaterial({
          color: couleur.clone(),
          transparent: true,
          opacity: opacite,
          blending: AdditiveBlending,
          depthWrite: false,
          side: DoubleSide,
        }),
      );

    // Les années, gravées une fois, posées dans chaque galerie.
    const annees = [2006, 2016, 2026, 2036, 2046].map((annee) => ({
      annee,
      ...texteGrave(String(annee), CHASSE_FIXE, 4),
    }));
    for (const a of annees) garder(a.texture);

    // Une arche de lumière : deux piliers et un demi-cercle, dans le plan de la galerie.
    function arche(demi: number, hauteur: number): CatmullRomCurve3 {
      const pts: Vector3[] = [new Vector3(0, 0, demi), new Vector3(0, hauteur, demi)];
      for (let i = 1; i < 24; i++) {
        const a = (i / 24) * Math.PI;
        pts.push(new Vector3(0, hauteur + Math.sin(a) * demi * 0.7, Math.cos(a) * demi));
      }
      pts.push(new Vector3(0, hauteur, -demi), new Vector3(0, 0, -demi));
      return new CatmullRomCurve3(pts, false, 'centripetal');
    }
    const geoArcheEntree = garder(new TubeGeometry(arche(DEMI_CHEMIN + 0.15, 2.7), 80, 0.022, 4));
    const geoArcheFin = garder(new TubeGeometry(arche(DEMI_CHEMIN - 0.2, 2.3), 80, 0.018, 4));
    const geoChemin = garder(new PlaneGeometry(2 * DEMI_LARGEUR + 2.4, 2 * DEMI_CHEMIN));

    for (const allee of dispo.allees) {
      const salle = o.salles.find((s) => s.id === allee.salle);
      const batiment = new Group();
      batiment.rotation.y = allee.angle;
      scene.add(batiment);
      const matieres: Galerie['matieres'] = [];
      const suivre = <T extends { opacity: number }>(matiere: T, pleine: number): T => {
        matieres.push({ matiere, pleine });
        return matiere;
      };

      // Le chemin : une bande d'encre un peu plus claire que la nuit.
      const chemin = new Mesh(
        geoChemin,
        suivre(
          garder(
            new MeshBasicMaterial({
              color: 0x141b3d,
              transparent: true,
              opacity: 0,
              depthWrite: false,
            }),
          ),
          0.5,
        ),
      );
      chemin.rotation.x = -Math.PI / 2;
      chemin.position.set(MILIEU_GALERIE + 0.4, 0.004, 0);
      chemin.renderOrder = 1;
      batiment.add(chemin);

      // La ligne du temps au milieu, et deux filets qui bordent le chemin.
      for (const [v, pleine, etire] of [
        [0, 1, 1],
        [DEMI_CHEMIN, 0.45, 1.12],
        [-DEMI_CHEMIN, 0.3, 1.12],
      ] as const) {
        const ligne = new Line(
          geoLigne,
          suivre(
            garder(
              new LineBasicMaterial({
                vertexColors: true,
                transparent: true,
                opacity: 0,
                blending: AdditiveBlending,
                depthWrite: false,
              }),
            ),
            pleine,
          ),
        );
        ligne.position.set(MILIEU_GALERIE + 0.4, 0.015, v);
        ligne.scale.x = etire;
        ligne.renderOrder = 2;
        batiment.add(ligne);
      }

      // Le nom de la salle, gravé au sol à l'entrée de la galerie, du côté du regard.
      if (salle) {
        const { texture, rapport } = texteGrave(salle.nom.toUpperCase(), SERIF, 10);
        garder(texture);
        const haut = 0.5;
        const nom = new Mesh(
          geoPlan,
          suivre(
            garder(
              new MeshBasicMaterial({
                map: texture,
                color: BLANC.clone().multiplyScalar(0.9),
                transparent: true,
                opacity: 0,
                blending: AdditiveBlending,
                depthWrite: false,
              }),
            ),
            0.85,
          ),
        );
        nom.scale.set(haut * rapport, haut, 1);
        nom.rotation.x = -Math.PI / 2;
        nom.position.set(
          MILIEU_GALERIE - DEMI_LARGEUR - 0.9 + (haut * rapport) / 2,
          0.02,
          DEMI_CHEMIN + 0.55,
        );
        nom.renderOrder = 3;
        batiment.add(nom);
      }

      // Les années, au bord du chemin.
      for (const { annee, texture, rapport } of annees) {
        const u = abscisse(annee);
        const haut = 0.3;
        const couleur = annee < 2026 ? LUEUR : annee > 2026 ? AURORE : BLANC;
        const marque = new Mesh(
          geoPlan,
          suivre(
            garder(
              new MeshBasicMaterial({
                map: texture,
                color: couleur.clone(),
                transparent: true,
                opacity: 0,
                blending: AdditiveBlending,
                depthWrite: false,
              }),
            ),
            0.55,
          ),
        );
        marque.scale.set(haut * rapport, haut, 1);
        marque.rotation.x = -Math.PI / 2;
        marque.position.set(MILIEU_GALERIE + u, 0.02, DEMI_CHEMIN - 0.32);
        marque.renderOrder = 3;
        batiment.add(marque);
      }

      // L'arche d'entrée, dorée, et celle du bout, cyan : on entre par le passé.
      const arches: Galerie['arches'] = [];
      for (const [geo, couleur, u, pleine] of [
        [geoArcheEntree, LUEUR, -DEMI_LARGEUR - 1.0, 0.55],
        [geoArcheFin, AURORE, DEMI_LARGEUR + 1.0, 0.4],
      ] as const) {
        const matiere = additif(couleur);
        const maille = new Mesh(geo, matiere);
        maille.position.x = MILIEU_GALERIE + u;
        batiment.add(maille);
        // Les deux piliers : c'est par eux que l'arche passe au plus près de la caméra.
        const piliers = [DEMI_CHEMIN, -DEMI_CHEMIN].map((v) => {
          const p = versMonde(allee.angle, u, v, 1.4);
          return new Vector3(p.x, p.y, p.z);
        });
        arches.push({ matiere, pleine, piliers });
      }

      galeries.set(allee.salle, { allee, batiment, matieres, arches });
    }

    // Le hall : des cercles gravés au sol, et au centre deux anneaux qui tournent
    // lentement, l'or du passé et le cyan de l'avenir.
    const hall = new Group();
    scene.add(hall);
    for (const [r, force] of [
      [RAYON_HALL, 0.32],
      [RAYON_HALL - 0.18, 0.12],
      [1.5, 0.22],
      [FIN_GALERIE + 1.6, 0.1],
    ] as const) {
      const cercle = new Mesh(garder(new RingGeometry(r - 0.025, r, 160)), additif(BLANC, force));
      cercle.rotation.x = -Math.PI / 2;
      cercle.position.y = 0.012;
      cercle.renderOrder = 2;
      hall.add(cercle);
    }
    const geoEmbleme = garder(new RingGeometry(1.25, 1.3, 96));
    const emblemes = [LUEUR, AURORE].map((couleur, i) => {
      const anneau = new Mesh(geoEmbleme, additif(couleur, 1));
      anneau.position.y = 2.1;
      anneau.rotation.y = i * (Math.PI / 2);
      hall.add(anneau);
      return anneau;
    });
    const socleHall = new Mesh(garder(new RingGeometry(0, 1.05, 64)), additif(BLANC, 0.06));
    socleHall.rotation.x = -Math.PI / 2;
    socleHall.position.y = 0.01;
    hall.add(socleHall);

    const presenceAllee = new Map(dispo.allees.map((a) => [a.salle, 0]));

    // ---------- Les socles ----------

    const geoSocle = garder(new BoxGeometry(0.9, 0.5, 0.9));
    const geoArete = garder(new EdgesGeometry(geoSocle));
    const matiereSocle = garder(new MeshBasicMaterial({ color: 0x0a0f28 }));

    // ---------- Les traits ----------

    const geoDebut = garder(new SphereGeometry(0.05, 10, 6));
    const traces = new Map<string, Trace>();
    for (const s of o.souvenirs) {
      const place = dispo.places.get(s.id);
      if (!place || s.trait.length < 2) continue;
      const angle = alleeDe(s.salle)?.angle ?? 0;
      const points = s.trait.map(([x, y, z]) => new Vector3(x, y, z));
      const courbe = new CatmullRomCurve3(points, false, 'centripetal');
      const segments = SEGMENTS[niveau];
      const radiaux = RADIAUX[niveau];
      const base = (natureDe(s) === 'archive' ? LUEUR : AURORE).clone();

      const groupe = new Group();
      groupe.position.set(place.x, place.y, place.z);
      groupe.scale.setScalar(ECHELLE);
      scene.add(groupe);

      const geometrie = garder(new TubeGeometry(courbe, segments, RAYON_TUBE, radiaux, false));
      geometrie.setDrawRange(0, 0);
      const tube = new Mesh(geometrie, garder(new MeshBasicMaterial({ color: base.clone() })));
      tube.name = 'tube';
      groupe.add(tube);

      // Le début du trait ne disparaît jamais : c'est ce qu'on garde.
      const debut = new Mesh(geoDebut, tube.material);
      const premier = points[0];
      if (premier) debut.position.copy(premier);
      groupe.add(debut);

      // Le halo vit dans sa propre scène, rendue en faible définition.
      const segmentsHalo = Math.round(segments / 2);
      const geoHalo = garder(
        new TubeGeometry(courbe, segmentsHalo, RAYON_HALO, RADIAUX_HALO, false),
      );
      geoHalo.setDrawRange(0, 0);
      const halo = new Mesh(
        geoHalo,
        garder(
          new MeshBasicMaterial({
            color: base.clone(),
            blending: AdditiveBlending,
            transparent: true,
            depthTest: false,
            depthWrite: false,
          }),
        ),
      );
      halo.name = 'halo';
      const groupeHalo = new Group();
      groupeHalo.position.copy(groupe.position);
      groupeHalo.scale.setScalar(ECHELLE);
      groupeHalo.add(halo);
      const debutHalo = new Mesh(geoDebut, halo.material);
      debutHalo.scale.setScalar(2.2);
      if (premier) debutHalo.position.copy(premier);
      groupeHalo.add(debutHalo);
      sceneHalo.add(groupeHalo);

      // Le reflet : le même tube, retourné sous le sol semi-transparent.
      let reflet: Group | null = null;
      let matiereReflet: MeshBasicMaterial | null = null;
      if (!diorama && !couper.has('reflets')) {
        matiereReflet = garder(
          new MeshBasicMaterial({
            color: base.clone(),
            transparent: true,
            opacity: 0.22,
            depthWrite: false,
          }),
        );
        reflet = new Group();
        reflet.position.set(place.x, -place.y, place.z);
        reflet.scale.set(ECHELLE, -ECHELLE, ECHELLE);
        const tubeReflet = new Mesh(geometrie, matiereReflet);
        tubeReflet.renderOrder = 0;
        reflet.add(tubeReflet);
        reflet.name = 'reflet';
        scene.add(reflet);
      }

      // Un souvenir net éclaire le sol sous lui.
      const flaque = new Mesh(
        geoPlan,
        garder(
          new MeshBasicMaterial({
            map: ronde,
            color: base.clone(),
            transparent: true,
            opacity: 0,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      flaque.rotation.x = -Math.PI / 2;
      flaque.position.set(place.x, 0.02, place.z);
      flaque.scale.setScalar(2.4);
      flaque.renderOrder = 2;
      flaque.name = 'flaque';
      scene.add(flaque);

      // Le socle : un bloc de verre sombre, bordé d'un liseré de la couleur du souvenir.
      const socle = new Group();
      socle.position.set(place.x, 0.25, place.z);
      socle.rotation.y = angle;
      const bloc = new Mesh(geoSocle, matiereSocle);
      bloc.renderOrder = 1;
      socle.add(bloc);
      const lisere = garder(
        new LineBasicMaterial({
          color: base.clone(),
          transparent: true,
          opacity: 0,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      );
      socle.add(new LineSegments(geoArete, lisere));
      socle.name = 'socle';
      scene.add(socle);

      // Ce qui s'est détaché de la fin : quelques points qui dérivent.
      const geoEclats = garder(new BufferGeometry());
      geoEclats.setAttribute('position', new BufferAttribute(new Float32Array(N_ECLATS * 3), 3));
      geoEclats.setAttribute('color', new BufferAttribute(new Float32Array(N_ECLATS * 3), 3));
      geoEclats.setDrawRange(0, 0);
      const eclats = new Points(
        geoEclats,
        garder(
          new PointsMaterial({
            size: 0.1,
            map: ronde,
            vertexColors: true,
            transparent: true,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      eclats.frustumCulled = false;
      eclats.renderOrder = 4;
      eclats.name = 'eclats';
      groupe.add(eclats);
      const eclatsDirections = new Float32Array(N_ECLATS * 3);
      for (let i = 0; i < N_ECLATS; i++) {
        const a = hacher(`${s.id}/a${i}`) * Math.PI * 2;
        const b = (hacher(`${s.id}/b${i}`) - 0.5) * Math.PI;
        eclatsDirections[i * 3] = Math.cos(a) * Math.cos(b) * 0.16;
        eclatsDirections[i * 3 + 1] = Math.sin(b) * 0.16 - 0.04;
        eclatsDirections[i * 3 + 2] = Math.sin(a) * Math.cos(b) * 0.16;
      }

      const placeVec = new Vector3(place.x, place.y, place.z);
      // Le pointeur vise la courbe elle-même, pas seulement ses points d'appui.
      const pointsMonde = courbe
        .getSpacedPoints(64)
        .map((p) => p.multiplyScalar(ECHELLE).add(placeVec));
      const centre = new Vector3();
      for (const p of points) centre.add(p);
      centre.divideScalar(points.length).multiplyScalar(ECHELLE).add(placeVec);

      const partReelle = limiter(o.parts[s.id] ?? 0, 0, 1);
      // L'arrivée est une vague, de 2006 vers 2046.
      const vague = (place.u + DEMI_LARGEUR) / (2 * DEMI_LARGEUR);
      traces.set(s.id, {
        id: s.id,
        salle: s.salle,
        rangAllee: rangs.get(s.salle) ?? 0,
        place,
        courbe,
        groupe,
        tube,
        debut,
        segments,
        groupeHalo,
        halo,
        segmentsHalo,
        reflet,
        matiereReflet,
        flaque,
        socle,
        lisere,
        angle,
        eclats,
        eclatsDirections,
        eclatsBase: new Float32Array(N_ECLATS * 3),
        eclatsRelatif: new Float32Array(N_ECLATS),
        partEclats: -1,
        base,
        couleur: base.clone(),
        pointsMonde,
        centre,
        part: reduit ? partReelle : 0,
        partReelle,
        phase: hacher(s.id),
        retard: reduit ? 0 : 0.5 + vague * 2.2 + hacher(`${s.id}/r`) * 0.25,
        survol: 0,
        frisson: 0,
        presence: 0,
        tourne: 0,
      });
    }
    for (const trace of traces.values()) teinter(trace);

    /** Plus un souvenir s'efface, plus sa lumière tire vers le violet de la rémanence. */
    function teinter(trace: Trace): void {
      trace.couleur.copy(trace.base).lerp(REMANENCE, (1 - trace.partReelle) * 0.45);
    }

    // ---------- La galaxie et les poussières (grand spectacle et fluide) ----------

    // Vue d'en haut, la rotonde est une galaxie : le hall en est le noyau, les galeries les bras.
    const anglesGaleries = dispo.allees.map((a) => a.angle);
    const ondesPoussiere = Array.from({ length: N_ONDES_POUSSIERE }, () => new Vector4(0, 0, 0, 0));
    const debutsOndes = new Float32Array(N_ONDES_POUSSIERE).fill(-1);
    /** Les réglages communs aux deux nuages de poussière. */
    const uPoussiere = {
      horloge: { value: 0 },
      echelle: { value: 1 },
      brume: { value: 0.02 },
      lumiere: { value: 1 },
      or: { value: LUEUR.clone() },
      cyan: { value: AURORE.clone() },
      ondes: { value: ondesPoussiere },
    };
    function semer(grains: Grain[], nom: string, derive: number): void {
      if (grains.length === 0) return;
      const n = grains.length;
      const positions = new Float32Array(n * 3);
      const temps = new Float32Array(n);
      const eclats = new Float32Array(n);
      const tailles = new Float32Array(n);
      const phases = new Float32Array(n);
      grains.forEach((g, i) => {
        positions[i * 3] = g.x;
        positions[i * 3 + 1] = g.y;
        positions[i * 3 + 2] = g.z;
        temps[i] = g.temps;
        eclats[i] = g.eclat;
        tailles[i] = g.taille;
        phases[i] = g.phase;
      });
      const geo = garder(new BufferGeometry());
      geo.setAttribute('position', new BufferAttribute(positions, 3));
      geo.setAttribute('temps', new BufferAttribute(temps, 1));
      geo.setAttribute('eclat', new BufferAttribute(eclats, 1));
      geo.setAttribute('taille', new BufferAttribute(tailles, 1));
      geo.setAttribute('phase', new BufferAttribute(phases, 1));
      const matiere = garder(
        new ShaderMaterial({
          uniforms: { ...uPoussiere, derive: { value: ambiance.anime ? derive : 0 } },
          vertexShader: SOMMET_POUSSIERE,
          fragmentShader: FRAGMENT_POINT,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
          fog: false,
        }),
      );
      const nuage = new Points(geo, matiere);
      nuage.frustumCulled = false;
      // Après le sol semi-transparent : la galaxie brille par-dessus.
      nuage.renderOrder = 2;
      nuage.name = nom;
      scene.add(nuage);
    }
    if (!couper.has('galaxie')) semer(galaxie(ambiance.galaxie, anglesGaleries), 'galaxie', 0.05);
    if (!couper.has('poussiere')) {
      semer(flottantes(ambiance.flottantes, anglesGaleries), 'poussiere', 0.35);
    }
    let lumiereAmbiance = 1;

    // ---------- Étincelles de la pose longue ----------

    const etincellesPos = new Float32Array(N_ETINCELLES * 3);
    const etincellesCouleur = new Float32Array(N_ETINCELLES * 3);
    const etincellesVitesse = new Float32Array(N_ETINCELLES * 3);
    const etincellesVie = new Float32Array(N_ETINCELLES);
    const etincellesVieMax = new Float32Array(N_ETINCELLES).fill(1);
    const geoEtincelles = garder(new BufferGeometry());
    geoEtincelles.setAttribute('position', new BufferAttribute(etincellesPos, 3));
    geoEtincelles.setAttribute('color', new BufferAttribute(etincellesCouleur, 3));
    const etincelles = new Points(
      geoEtincelles,
      garder(
        new PointsMaterial({
          size: 0.08,
          map: ronde,
          vertexColors: true,
          transparent: true,
          blending: AdditiveBlending,
          depthWrite: false,
        }),
      ),
    );
    etincelles.frustumCulled = false;
    etincelles.renderOrder = 5;
    scene.add(etincelles);
    let prochaineEtincelle = 0;
    let etincellesVivantes = false;

    // ---------- Ondes de ravivage ----------

    const geoAnneau = garder(new RingGeometry(0.94, 1, 128));
    const anneaux: Anneau[] = Array.from({ length: N_ANNEAUX }, () => {
      const maille = new Mesh(
        geoAnneau,
        garder(
          new MeshBasicMaterial({
            color: LUEUR.clone(),
            transparent: true,
            opacity: 0,
            blending: AdditiveBlending,
            depthWrite: false,
          }),
        ),
      );
      maille.rotation.x = -Math.PI / 2;
      maille.visible = false;
      maille.renderOrder = 2;
      scene.add(maille);
      return { maille, actif: false, debut: 0, origine: new Vector3(), touches: new Set<string>() };
    });
    let flash = 0;

    // ---------- La traînée du pointeur (2D, par-dessus la scène) ----------

    let trainee: CanvasRenderingContext2D | null = null;
    if (!diorama && !reduit && !couper.has('trainee')) {
      toileTrainee = document.createElement('canvas');
      toileTrainee.className = 'scene__trainee';
      toileTrainee.setAttribute('aria-hidden', 'true');
      hote.appendChild(toileTrainee);
      trainee = toileTrainee.getContext('2d');
    }
    type Echantillon = { x: number; y: number; t: number };
    let dernierEchantillon: Echantillon | null = null;
    const segmentsTrainee: [Echantillon, Echantillon][] = [];
    let dernierTrait = 0;
    let traineeVide = true;

    // ---------- État ----------

    let salleCourante =
      o.salle && rangs.has(o.salle)
        ? o.salle
        : (dispo.allees.find((a) => a.souvenirs.length > 0)?.salle ?? dispo.allees[0]?.salle ?? '');
    let vise: string | null = null;
    let survolId: string | null = null;
    let pose: Pose | null = null;
    let eclat = 1;
    let eclatCible = 1;
    let defil = 0;
    let defilLisse = 0;
    let zoom = 1;
    let zoomLisse = 1;
    let lacetUtil = 0;
    let tangageUtil = 0;
    /** Vitesse du défilement le long de la salle, en unités par seconde (l'inertie). */
    let vitesseVoyage = 0;
    let voyage = 0;
    /** Demi-largeur de salle visible à l'écran, et jusqu'où la vue peut glisser. */
    let demiVisible = 6;
    let bornesVoyage = { min: 0, max: 0 };
    let visibleEcran = true;
    let debutScene = -1;
    let zoneHaut = 0;
    let zoneBas = 0;
    const pointeur = new Vector2(0, 0);
    let pointeurActif = false;
    /** La caméra reste où elle est : la visite guidée est en pause. */
    let fige = false;

    const cam: Camera = {
      cible: new Vector3(0, 2.4, 0),
      distance: 14,
      tangage: 0.3,
      lacet: 0,
      decalage: 0,
    };
    const objectif: Camera = {
      cible: new Vector3(),
      distance: 14,
      tangage: 0.3,
      lacet: 0,
      decalage: 0,
    };

    // ---------- Le bâtiment, vu du dehors ----------

    let dehors = o.dehors === true;
    /**
     * L'entrée ou la sortie en cours : son début (secondes) et l'état d'où elle part, pour
     * qu'un demi-tour reprenne les portes et les vitres là où elles sont.
     */
    let transition: { sens: 'entree' | 'sortie'; debut: number; depart: DepartPorte } | null = null;
    /** La caméra franchit la porte ; une autre demande (visite, salle, souvenir) l'en libère. */
    let passage = -1;
    let portes = dehors ? 0 : 1;
    let coque = dehors ? 1 : 0;
    /** Dehors, s'approcher rapproche la caméra des portes ; assez près, on entre. */
    let zoomDehors = 1;
    /** La caméra saute à son objectif à la prochaine image : la coupe directe. */
    let sauter = false;
    // La porte est du côté où la caméra arrive : on entre face à la salle de départ.
    const angleEntree = faceEntree((alleeDe(salleCourante)?.angle ?? 0) - 0.3 - Math.PI / 2);

    const musee = new Group();
    musee.name = 'musee';
    scene.add(musee);
    const matieresMusee: { matiere: Material; pleine: number }[] = [];
    const suivreMusee = <T extends Material>(matiere: T, pleine: number): T => {
      matieresMusee.push({ matiere, pleine });
      matiere.transparent = true;
      return garder(matiere);
    };
    const verre = suivreMusee(
      new MeshBasicMaterial({ color: '#86a8ff', depthWrite: false, side: DoubleSide }),
      0.07,
    );
    const pierre = suivreMusee(new MeshBasicMaterial({ color: 0x0b1026 }), 1);
    const filet = suivreMusee(
      new LineBasicMaterial({ color: '#e6cf98', blending: AdditiveBlending, depthWrite: false }),
      0.5,
    );
    const lanterne = suivreMusee(
      new MeshBasicMaterial({
        color: LUEUR.clone(),
        blending: AdditiveBlending,
        depthWrite: false,
      }),
      1,
    );
    const geoLanterne = garder(new SphereGeometry(0.14, 10, 6));
    const L = LONGUEUR_FACE;
    const H = HAUTEUR_MUR;
    const W = LARGEUR_PORTE;
    const HP = HAUTEUR_PORTE;
    const SOCLE = 0.6;
    /** Un panneau de verre dans le plan de la face (x = APOTHEME), de z0 à z1 et de y0 à y1. */
    const vitre = (z0: number, z1: number, y0: number, y1: number, x = APOTHEME): Mesh => {
      const m = new Mesh(garder(new PlaneGeometry(z1 - z0, y1 - y0)), verre);
      m.rotation.y = Math.PI / 2;
      m.position.set(x, (y0 + y1) / 2, (z0 + z1) / 2);
      m.renderOrder = 6;
      return m;
    };
    const geoPlinthe = garder(new BoxGeometry(0.5, SOCLE, L));
    const geoCorniche = garder(new BoxGeometry(0.8, 0.8, L + 0.7));
    const geoPilier = garder(new BoxGeometry(0.7, H + 0.8, 0.7));
    let battantGauche: Group | null = null;
    let battantDroit: Group | null = null;
    // En diorama, le pavillon s'allège : les baies se lisent à leurs meneaux, sans grands
    // panneaux transparents à mélanger ; seules la façade de la porte et ses lanternes restent.
    for (const f of anglesFaces()) {
      const porte = Math.abs(f - angleEntree) < 1e-6;
      const face = new Group();
      face.rotation.y = f;
      musee.add(face);
      if (porte) {
        face.add(vitre(-L / 2, -W / 2, SOCLE, H), vitre(W / 2, L / 2, SOCLE, H));
        face.add(vitre(-W / 2, W / 2, HP, H));
      } else if (!diorama) {
        face.add(vitre(-L / 2, L / 2, SOCLE, H));
      }
      const plinthe = new Mesh(geoPlinthe, pierre);
      plinthe.position.set(APOTHEME, SOCLE / 2, 0);
      if (porte) {
        // La plinthe s'interrompt sous la porte.
        plinthe.scale.z = 1;
        const gauche = new Mesh(geoPlinthe, pierre);
        const part = (L / 2 - W / 2) / L;
        gauche.scale.z = part;
        gauche.position.set(APOTHEME, SOCLE / 2, -L / 2 + (L * part) / 2);
        const droite = gauche.clone();
        droite.position.z = -gauche.position.z;
        face.add(gauche, droite);
      } else {
        face.add(plinthe);
      }
      const corniche = new Mesh(geoCorniche, pierre);
      corniche.position.set(APOTHEME, H + 0.4, 0);
      face.add(corniche);
      const pilier = new Mesh(geoPilier, pierre);
      pilier.position.set(APOTHEME, (H + 0.8) / 2, L / 2);
      face.add(pilier);
      if (!diorama) {
        const feu = new Mesh(geoLanterne, lanterne);
        feu.position.set(APOTHEME + 0.2, H + 1.05, L / 2);
        face.add(feu);
      }

      // Les meneaux : des filets de lumière pâle qui découpent les baies.
      const traits: number[] = [];
      const segment = (z0: number, y0: number, z1: number, y1: number) =>
        traits.push(APOTHEME + 0.03, y0, z0, APOTHEME + 0.03, y1, z1);
      for (let k = 1; k < 8; k++) {
        const z = -L / 2 + (k * L) / 8;
        if (porte && Math.abs(z) < W / 2 + 0.2) {
          segment(z, HP, z, H);
        } else {
          segment(z, SOCLE, z, H);
        }
      }
      segment(-L / 2, H, L / 2, H);
      segment(-L / 2, 5.2, L / 2, 5.2);
      if (porte) {
        segment(-L / 2, SOCLE, -W / 2, SOCLE);
        segment(W / 2, SOCLE, L / 2, SOCLE);
        segment(-W / 2, HP, W / 2, HP);
        segment(-W / 2, 0, -W / 2, HP);
        segment(W / 2, 0, W / 2, HP);
      } else {
        segment(-L / 2, SOCLE, L / 2, SOCLE);
      }
      const geoTraits = garder(new BufferGeometry());
      geoTraits.setAttribute('position', new BufferAttribute(new Float32Array(traits), 3));
      const meneaux = new LineSegments(geoTraits, filet);
      meneaux.renderOrder = 7;
      face.add(meneaux);

      if (!porte) continue;
      // Les deux battants : une vitre cerclée d'or, qui coulisse derrière le mur.
      const geoBattant = garder(new PlaneGeometry(W / 2, HP));
      const cadre = garder(new BufferGeometry());
      cadre.setAttribute(
        'position',
        new BufferAttribute(
          new Float32Array([
            0,
            0,
            -W / 4,
            0,
            HP,
            -W / 4,
            0,
            HP,
            -W / 4,
            0,
            HP,
            W / 4,
            0,
            HP,
            W / 4,
            0,
            0,
            W / 4,
            0,
            0,
            W / 4,
            0,
            0,
            -W / 4,
            0,
            1.1,
            -0.15,
            0,
            2.3,
            -0.15,
          ]),
          3,
        ),
      );
      const battant = (sens: 1 | -1): Group => {
        const g = new Group();
        const v = new Mesh(geoBattant, verre);
        v.rotation.y = Math.PI / 2;
        v.position.y = HP / 2;
        v.renderOrder = 6;
        const bord = new LineSegments(cadre, filet);
        bord.scale.z = sens;
        bord.renderOrder = 7;
        g.add(v, bord);
        g.position.set(APOTHEME + 0.12, 0, (sens * W) / 4);
        face.add(g);
        return g;
      };
      battantGauche = battant(-1);
      battantDroit = battant(1);
      // De chaque côté de la porte, une lanterne ; au-dessus, le nom du musée.
      for (const z of [-W / 2 - 0.5, W / 2 + 0.5]) {
        const l = new Mesh(geoLanterne, lanterne);
        l.position.set(APOTHEME + 0.35, HP - 0.3, z);
        l.scale.setScalar(1.3);
        face.add(l);
      }
      const { texture, rapport } = texteGrave('RÉMANENCE', SERIF, 18);
      garder(texture);
      const enseigne = new Mesh(
        geoPlan,
        suivreMusee(
          new MeshBasicMaterial({
            map: texture,
            color: BLANC.clone(),
            blending: AdditiveBlending,
            depthWrite: false,
          }),
          0.95,
        ),
      );
      enseigne.scale.set(0.6 * rapport, 0.6, 1);
      enseigne.rotation.y = Math.PI / 2;
      enseigne.position.set(APOTHEME + 0.45, H + 0.4, 0);
      enseigne.renderOrder = 8;
      face.add(enseigne);
      // Le parvis : deux filets d'or mènent à la porte, et une flaque de lumière au seuil.
      const parvis = garder(new BufferGeometry());
      parvis.setAttribute(
        'position',
        new BufferAttribute(
          new Float32Array([
            APOTHEME,
            0.02,
            -W / 2,
            APOTHEME + 12,
            0.02,
            -W * 1.2,
            APOTHEME,
            0.02,
            W / 2,
            APOTHEME + 12,
            0.02,
            W * 1.2,
          ]),
          3,
        ),
      );
      face.add(new LineSegments(parvis, filet));
      const seuil = new Mesh(
        geoPlan,
        suivreMusee(
          new MeshBasicMaterial({
            map: ronde,
            color: LUEUR.clone(),
            blending: AdditiveBlending,
            depthWrite: false,
          }),
          0.35,
        ),
      );
      seuil.rotation.x = -Math.PI / 2;
      seuil.position.set(APOTHEME + 2, 0.03, 0);
      seuil.scale.set(6, 5, 1);
      seuil.renderOrder = 2;
      face.add(seuil);
    }
    {
      // La verrière : six nervures courbes qui montent des angles vers un faîte.
      const n = 16;
      const pts: number[] = [];
      for (let k = 0; k < 6; k++) {
        const a = (k * Math.PI) / 3;
        for (let i = 0; i < n; i++) {
          for (const s of [i / n, (i + 1) / n]) {
            const r = RAYON_SOMMET * (1 - s);
            pts.push(Math.cos(a) * r, H + 0.8 + 5 * Math.sin((s * Math.PI) / 2), -Math.sin(a) * r);
          }
        }
      }
      const geoVerriere = garder(new BufferGeometry());
      geoVerriere.setAttribute('position', new BufferAttribute(new Float32Array(pts), 3));
      const verriere = new LineSegments(geoVerriere, filet);
      verriere.renderOrder = 7;
      musee.add(verriere);
    }

    function appliquerMusee(): void {
      musee.visible = coque > 0.005;
      if (!musee.visible) return;
      for (const { matiere, pleine } of matieresMusee) matiere.opacity = pleine * coque;
      const ouvert = (portes * W) / 2;
      if (battantGauche) battantGauche.position.z = -W / 4 - ouvert;
      if (battantDroit) battantDroit.position.z = W / 4 + ouvert;
    }
    appliquerMusee();

    function entrerDans(coupe: boolean): void {
      if (!dehors) {
        // Déjà entré, la caméra encore dans la porte : une coupe la rend à l'intérieur.
        if (coupe) couperPassage();
        return;
      }
      dehors = false;
      lacetUtil = 0;
      tangageUtil = 0;
      zoomDehors = 1;
      if (coupe || reduit) {
        transition = null;
        passage = -1;
        portes = 1;
        coque = 0;
        sauter = true;
        appliquerMusee();
      } else {
        const debut = performance.now() / 1000;
        transition = { sens: 'entree', debut, depart: { portes, coque } };
        passage = debut;
      }
    }

    /**
     * Une demande de l'intérieur arrive pendant le travelling : la caméra la suit tout de
     * suite ; les portes et les vitres finissent de s'effacer sans saut.
     */
    function couperPassage(): void {
      passage = -1;
    }

    /** Une demande de l'intérieur (une salle, un souvenir, le temps) fait entrer sans détour. */
    function entrerSeul(): void {
      if (!dehors) {
        couperPassage();
        return;
      }
      entrerDans(true);
      rappels.porte(true);
    }

    let tailleComposeur = { l: 0, h: 0, ratio: 0 };
    function ajuster(): void {
      ({ l, h } = dimensions());
      camera.aspect = l / h;
      camera.fov = camera.aspect < 0.8 ? FOV_PORTRAIT : FOV;
      camera.updateProjectionMatrix();
      ratio = ratioPermis();
      renderer.setPixelRatio(ratio);
      renderer.setSize(l, h, false);
      const d = DIVISEUR_HALO[niveau];
      const lh = Math.max(1, Math.round((l * ratio) / d));
      const hh = Math.max(1, Math.round((h * ratio) / d));
      cibleHalo.setSize(lh, hh);
      cibleFlou.setSize(lh, hh);
      if (composeur) {
        // setPixelRatio redimensionne déjà : on ne refait que ce qui a changé.
        const tailleChangee = l !== tailleComposeur.l || h !== tailleComposeur.h;
        if (tailleChangee) composeur.setSize(l, h);
        if (ratio !== tailleComposeur.ratio) composeur.setPixelRatio(ratio);
        tailleComposeur = { l, h, ratio };
      }
      uEtoiles.ratio.value = ratio;
      // Taille d'un grain de poussière : sa taille dans la scène, ramenée en pixels.
      const pixelsParUnite = (h * ratio) / (2 * Math.tan((camera.fov * Math.PI) / 360));
      uPoussiere.echelle.value = 0.07 * pixelsParUnite;
      if (toileTrainee && trainee && toileTrainee.width !== Math.max(1, Math.round(l / 2))) {
        // La traînée est floue par nature : une demi-définition suffit, et coûte quatre fois moins.
        toileTrainee.width = Math.max(1, Math.round(l / 2));
        toileTrainee.height = Math.max(1, Math.round(h / 2));
        trainee.setTransform(0.5, 0, 0, 0.5, 0, 0);
        traineeVide = true;
      }
    }
    ajuster();

    /** Où la caméra veut aller, selon la salle au premier plan et le souvenir visé. */
    function viserObjectif(t: number): void {
      const aspect = l / h;
      const portrait = aspect < 0.8;
      const tanH = Math.tan((camera.fov * Math.PI) / 360);
      const balance = reduit || diorama || vise ? 0 : 0.12 * Math.sin((t * 2 * Math.PI) / 70);
      // L'allée fuit à peine en biais : de la profondeur, mais les traits restent de face.
      const biais = -0.3;
      if (!Number.isFinite(lacetUtil)) lacetUtil = 0;
      tangageUtil = limiter(tangageUtil, TANGAGE_MIN, TANGAGE_MAX);
      // Vue de côté, la caméra s'élève : les traits s'étagent au lieu de s'empiler.
      const hausse = plongee(lacetUtil);
      /**
       * Le regard se règle dans le repère de la galerie, puis tourne avec elle autour
       * du hall, par le plus court chemin : changer de salle fait tourner la rotonde.
       */
      const regarder = (angle: number, local: number): number => {
        const tour = 2 * Math.PI;
        return angle + tour * Math.round((cam.lacet - local - angle) / tour) + local;
      };

      const age = !dehors && passage >= 0 ? t - passage : -1;
      if (dehors || age >= 0) {
        const haut = zoneBas > zoneHaut + 40 ? zoneHaut : 0;
        const bas = zoneBas > zoneHaut + 40 ? zoneBas : h;
        objectif.lacet = regarder(angleEntree + Math.PI / 2, dehors ? lacetUtil : 0);
        if (dehors || age < ENTREE.attente) {
          // Dehors : tout le pavillon tient à l'écran, vu d'un peu plus haut que la corniche.
          const tanZ = tanH * ((bas - haut) / h);
          const demi = portrait ? 22 : 30;
          const ajuste = Math.max(demi / (tanH * aspect), 11 / Math.max(0.05, tanZ)) + 24;
          objectif.distance = ajuste * (dehors ? zoomDehors : 1);
          objectif.tangage = limiter(0.14 + tangageUtil * 0.5, 0.02, 0.7);
          objectif.cible.set(0, 3.2, 0);
          objectif.decalage = (haut + bas) / 2 - h / 2;
        } else {
          // Le passage : la caméra franchit la porte, à hauteur d'homme.
          const r = APOTHEME * 0.55;
          objectif.distance = 6;
          objectif.tangage = 0.05;
          objectif.cible.set(Math.cos(angleEntree) * r, 2, -Math.sin(angleEntree) * r);
          objectif.decalage = 0;
        }
        return;
      }

      if (vise) {
        const trace = traces.get(vise);
        if (trace) {
          objectif.lacet = regarder(trace.angle, biais + lacetUtil);
          const d = portrait ? 8.5 : 7.4;
          objectif.distance = d;
          objectif.tangage = limiter(0.12 + tangageUtil + hausse * 0.5, 0.03, 1.1);
          objectif.cible.copy(trace.centre);
          objectif.decalage = 0;
          // Le trait se range d'un côté ; son cartel occupe l'autre.
          if (portrait) {
            objectif.cible.y -= d * tanH * 0.42;
          } else {
            const decalage = d * tanH * aspect * 0.36;
            objectif.cible.x += Math.cos(objectif.lacet) * decalage;
            objectif.cible.z -= Math.sin(objectif.lacet) * decalage;
          }
          return;
        }
      }

      // La salle au premier plan, posée dans la bande laissée libre par le texte.
      const allee = dispo.allees.find((a) => a.salle === salleCourante) ?? dispo.allees[0];
      if (!allee) return;
      const haut = zoneBas > zoneHaut + 40 ? zoneHaut : 0;
      const bas = zoneBas > zoneHaut + 40 ? zoneBas : h;
      const hauteurZone = bas - haut;
      objectif.decalage = (haut + bas) / 2 - h / 2;
      const tanZ = tanH * (hauteurZone / h);
      objectif.lacet = regarder(allee.angle, biais + lacetUtil + balance);
      // Grand spectacle et fluide, sur un écran assez large : toute la rotonde tient à
      // l'écran, la galerie choisie face au regard. Sinon, une galerie à la fois.
      const entier = !diorama && !portrait;
      const vide = entier || allee.souvenirs.length === 0;
      const xMin = vide ? -DEMI_LARGEUR : allee.xMin;
      const xMax = vide ? DEMI_LARGEUR : allee.xMax;
      // Sur un écran étroit, on voit une part de la salle, de face, et l'on fait défiler le reste.
      const demiLargeur = entier
        ? FIN_GALERIE * 0.95
        : portrait
          ? Math.min(2.6, Math.max(2.2, (xMax - xMin) / 2 + 1.5))
          : Math.max(3.2, (xMax - xMin) / 2 + 1.5);
      const demiHauteur = entier ? FIN_GALERIE * 0.42 : 1.9;
      const raccourci = entier ? 1 : Math.cos(biais) * 1.08;
      const d = Math.max((demiLargeur * raccourci) / (tanH * aspect), demiHauteur / tanZ) + 1.2;
      // Toutes les bornes viennent de cadrage.ts, testées à part.
      const avant = borner(
        { lacet: lacetUtil, tangage: tangageUtil, zoom, voyage },
        { xMin, xMax, demiVisible },
      );
      zoom = avant.zoom;
      objectif.distance = distanceSure(
        limiter(d, 4.5, 60) * (1 + defilLisse * 0.8) * zoomLisse * recul(lacetUtil),
      );
      demiVisible = (objectif.distance * tanH * aspect) / Math.cos(biais) / recul(lacetUtil);
      bornesVoyage = vide ? { min: 0, max: 0 } : course(xMin, xMax, demiVisible);
      voyage = limiter(avant.voyage, bornesVoyage.min, bornesVoyage.max);
      objectif.tangage = limiter(
        (portrait ? 0.4 : entier ? 0.74 : 0.26) + tangageUtil + hausse + defilLisse * 0.12,
        0.03,
        1.25,
      );
      if (entier) {
        // Le hall au centre, un peu tiré vers la galerie choisie.
        const c = versMonde(allee.angle, -MILIEU_GALERIE * 0.86, 0, 0.6);
        objectif.cible.set(c.x, c.y, c.z);
      } else {
        const c = versMonde(allee.angle, (xMin + xMax) / 2 + voyage);
        objectif.cible.set(c.x, c.y, c.z);
      }
    }

    function appliquerDecalage(): void {
      const dy = Math.round(cam.decalage);
      if (Math.abs(dy) < 1) {
        if (camera.view?.enabled) camera.clearViewOffset();
        return;
      }
      camera.setViewOffset(l, h, 0, -dy, l, h);
    }

    // ---------- Viser au pointeur ----------

    const lanceur = new Raycaster();
    const ndc = new Vector2();
    const pointMonde = new Vector3();

    function viserAuPointeur(x: number, y: number): string | null {
      const rect = toile.getBoundingClientRect();
      if (rect.width === 0 || rect.height === 0) return null;
      // Dehors, les traits se devinent à travers les vitres : on ne les vise pas.
      if (dehors || passage >= 0) return null;
      ndc.set(((x - rect.left) / rect.width) * 2 - 1, -((y - rect.top) / rect.height) * 2 + 1);
      lanceur.setFromCamera(ndc, camera);
      const rayon = lanceur.ray;
      // Une tolérance d'environ quatorze pixels, quelle que soit la distance.
      const parPixel = (2 * Math.tan((camera.fov * Math.PI) / 360)) / rect.height;
      let meilleur: string | null = null;
      let meilleurScore = 1;
      for (const trace of traces.values()) {
        if (trace.presence < 0.3) continue;
        const distanceCentre = camera.position.distanceTo(trace.centre);
        const tolerance = Math.max(0.05, 14 * parPixel * distanceCentre);
        if (rayon.distanceSqToPoint(trace.centre) > (ECHELLE * 1.8 + tolerance) ** 2) continue;
        const tol2 = tolerance * tolerance;
        // Les points suivent la rotation du trait.
        const angle = trace.groupe.rotation.y;
        const cosA = Math.cos(angle);
        const sinA = Math.sin(angle);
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
      }
      return meilleur;
    }

    function changerSurvol(id: string | null): void {
      if (id === survolId) return;
      survolId = id;
      toile.style.cursor = id ? 'pointer' : 'grab';
      // Les voisins frémissent quand on s'approche d'un trait.
      const trace = id ? traces.get(id) : undefined;
      if (trace && !reduit) {
        for (const autre of traces.values()) {
          if (autre.id === id || autre.salle !== trace.salle) continue;
          const d = Math.abs(autre.place.u - trace.place.u);
          if (d < 4) autre.frisson = Math.max(autre.frisson, 0.35 * (1 - d / 4));
        }
      }
      rappels.survol(id);
    }

    // ---------- Pointeur et toucher ----------

    interface Appui {
      id: number;
      x: number;
      y: number;
      dernierX: number;
      dernierT: number;
      dernierY: number;
      debut: number;
      deplace: boolean;
      pose: boolean;
    }
    let appui: Appui | null = null;

    toile.style.cursor = 'grab';
    toile.addEventListener(
      'pointerdown',
      (e) => {
        if (e.pointerType === 'mouse' && e.button !== 0) return;
        vitesseVoyage = 0;
        appui = {
          id: e.pointerId,
          x: e.clientX,
          y: e.clientY,
          dernierX: e.clientX,
          dernierY: e.clientY,
          dernierT: performance.now(),
          debut: performance.now(),
          deplace: false,
          pose: false,
        };
        try {
          toile.setPointerCapture(e.pointerId);
        } catch {
          // Capture refusée : les mouvements hors du canevas seront perdus, rien de grave.
        }
        // Maintenir sur un trait le choisit puis le ravive ; sur le souvenir déjà approché,
        // l'appui le redessine directement.
        const vise0 = vise ?? viserAuPointeur(e.clientX, e.clientY);
        if (vise0) {
          window.clearTimeout(minuteriePose);
          minuteriePose = window.setTimeout(
            () => {
              if (!appui || appui.deplace) return;
              if (vise !== vise0) rappels.choisir(vise0);
              if (vise !== vise0) return;
              appui.pose = true;
              api.poser(true);
            },
            vise ? 170 : 320,
          );
        }
      },
      { signal },
    );

    toile.addEventListener(
      'pointermove',
      (e) => {
        const rect = toile.getBoundingClientRect();
        pointeur.set(
          ((e.clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
          -((e.clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1,
        );
        pointeurActif = true;
        if (appui && appui.id === e.pointerId) {
          // Pendant l'appui maintenu, un petit tremblement de la main ne l'annule pas.
          const tolerance = appui.pose ? 28 : 7;
          if (!appui.deplace && Math.hypot(e.clientX - appui.x, e.clientY - appui.y) > tolerance) {
            appui.deplace = true;
            window.clearTimeout(minuteriePose);
            if (appui.pose) {
              appui.pose = false;
              if (api.poser(false) >= APPUI_INTERROMPU) rappels.poseInterrompue();
            }
          }
          if (appui.deplace) {
            const maintenant = performance.now();
            const dx = e.clientX - appui.dernierX;
            const dy = e.clientY - appui.dernierY;
            // Écran étroit : la salle ne tient pas en largeur, glisser la fait défiler
            // le long du temps. Ailleurs, glisser fait tourner autour de la salle.
            const defile = !vise && l / Math.max(1, h) < 0.8;
            fige = false;
            if (defile) {
              const pas = (-dx * 2 * demiVisible) / Math.max(1, l);
              voyage = limiter(voyage + pas, bornesVoyage.min, bornesVoyage.max);
              // L'inertie : la vitesse du geste se prolonge au relâcher.
              const dtGeste = Math.max(8, maintenant - appui.dernierT) / 1000;
              vitesseVoyage = vitesseVoyage * 0.6 + (pas / dtGeste) * 0.4;
            }
            // La rotation est libre, sur 360°, et reste où on la laisse.
            if (!defile) lacetUtil -= dx * 0.006;
            tangageUtil = limiter(tangageUtil + dy * 0.004, TANGAGE_MIN, TANGAGE_MAX);
            appui.dernierT = maintenant;
          }
          appui.dernierX = e.clientX;
          appui.dernierY = e.clientY;
          return;
        }
        if (e.pointerType === 'mouse') changerSurvol(viserAuPointeur(e.clientX, e.clientY));
      },
      { signal },
    );

    const finAppui = (e: PointerEvent, annule: boolean) => {
      if (!appui || appui.id !== e.pointerId) return;
      const fini = appui;
      appui = null;
      window.clearTimeout(minuteriePose);
      if (fini.pose) {
        // Sur le trait, la pose ne commence qu'après un appui déjà long : tout lâcher compte.
        if (api.poser(false) >= 0) rappels.poseInterrompue();
        return;
      }
      if (!fini.deplace || performance.now() - fini.dernierT > 120 || reduit) vitesseVoyage = 0;
      if (annule || fini.deplace || performance.now() - fini.debut > 450) return;
      const id = viserAuPointeur(e.clientX, e.clientY);
      if (id) rappels.choisir(id);
      else rappels.fond();
    };
    toile.addEventListener('pointerup', (e) => finAppui(e, false), { signal });
    toile.addEventListener('pointercancel', (e) => finAppui(e, true), { signal });
    toile.addEventListener(
      'pointerleave',
      () => {
        changerSurvol(null);
        pointeurActif = false;
      },
      { signal },
    );
    // Le doigt posé longtemps ne doit pas ouvrir le menu du navigateur.
    toile.addEventListener('contextmenu', (e) => e.preventDefault(), { signal });
    // Double-clic : on retrouve le cadrage de la salle.
    toile.addEventListener('dblclick', () => api.recadrer(), { signal });
    // Molette horizontale (ou Maj + molette) : voyage dans le temps le long de la salle.
    // La molette verticale reste au défilement de la page.
    toile.addEventListener(
      'wheel',
      (e) => {
        const horizontal = Math.abs(e.deltaX) > Math.abs(e.deltaY);
        e.preventDefault();
        // La molette seule approche ou recule ; à l'horizontale (ou avec Maj), elle voyage.
        if (!horizontal && !e.shiftKey) {
          api.zoomer(limiter(e.deltaY, -120, 120) * 0.0012);
          return;
        }
        const delta = horizontal ? e.deltaX : e.deltaY;
        api.voyager(delta * 0.05);
      },
      { signal, passive: false },
    );

    window.addEventListener(
      'pointermove',
      (e) => {
        if (!trainee || !visibleEcran) return;
        const p = { x: e.clientX, y: e.clientY, t: performance.now() };
        if (dernierEchantillon && p.t - dernierEchantillon.t < 140) {
          segmentsTrainee.push([dernierEchantillon, p]);
        }
        dernierEchantillon = p;
        dernierTrait = p.t;
      },
      { signal, passive: true },
    );
    // Le pointeur quitte la fenêtre : la prochaine traînée ne doit pas s'y raccrocher.
    window.addEventListener(
      'pointerout',
      (e) => {
        if (e.relatedTarget === null) dernierEchantillon = null;
      },
      { signal, passive: true },
    );

    window.addEventListener('resize', ajuster, { signal });
    document.addEventListener('visibilitychange', () => boucler(), { signal });
    toile.addEventListener(
      'webglcontextlost',
      (e) => {
        e.preventDefault();
        perdu = true;
        boucler();
        rappels.perte();
      },
      { signal },
    );

    // ---------- La boucle ----------

    let dernier = 0;
    let imagePrecedente = 0;
    let debutCompte = 0;
    let imagesCompte = 0;
    let tempsCalcul = 0;
    let tempsRendu = 0;

    function doitTourner(): boolean {
      return !detruite && !perdu && visibleEcran && document.visibilityState === 'visible';
    }

    function boucler(): void {
      if (doitTourner()) {
        if (!raf) {
          dernier = performance.now();
          raf = requestAnimationFrame(image);
        }
      } else if (raf) {
        cancelAnimationFrame(raf);
        raf = 0;
      }
    }

    function image(maintenant: number): void {
      raf = requestAnimationFrame(image);
      // Rien n'est rendu avant la préparation : la première image ne doit pas compiler.
      if (!prete) {
        dernier = maintenant;
        return;
      }
      const dt = Math.min(0.05, Math.max(0, (maintenant - dernier) / 1000));
      dernier = maintenant;
      const t = maintenant / 1000;
      if (debutScene < 0) debutScene = t;
      const avant = performance.now();
      animer(dt, t, maintenant);
      const milieu = performance.now();
      rendre();
      if (elements.compteur) {
        tempsCalcul += milieu - avant;
        tempsRendu += performance.now() - milieu;
      }
      compter(maintenant);
    }

    // ---------- La définition qui s'adapte ----------

    // Les écarts entre images, par fenêtres d'une demi-seconde. Les premières images après
    // la préparation ne comptent pas ; un onglet caché non plus ; un trou de plus d'une
    // seconde est une pause du navigateur, pas une lenteur de l'appareil.
    const ecarts = new Float32Array(90);
    let nEcarts = 0;
    let debutFenetre = -1;
    let lentesDeSuite = 0;
    let sauteesFenetre = 0;
    let bonnesDeSuite = 0;
    let tenuesDeSuite = 0;
    let echec: { valeur: number; depuis: number } | null = null;
    let mesureFaite = false;
    let prete = false;
    let debutCompteMesure = Number.POSITIVE_INFINITY;

    function mediane(): number {
      const vue = ecarts.subarray(0, nEcarts);
      vue.sort();
      return vue[Math.floor(nEcarts / 2)] ?? 0;
    }

    function adapter(maintenant: number): void {
      const ecart = maintenant - imagePrecedente;
      imagePrecedente = maintenant;
      if (!prete || maintenant < debutCompteMesure || document.hidden || ecart > 1000) {
        debutFenetre = -1;
        return;
      }
      if (debutFenetre < 0) {
        debutFenetre = maintenant;
        nEcarts = 0;
        sauteesFenetre = 0;
        return;
      }
      if (nEcarts < ecarts.length) ecarts[nEcarts++] = ecart;
      if (ecart > ECART_SAUTE) sauteesFenetre++;
      if (maintenant - debutFenetre < 500 || nEcarts < 8) return;
      const m = mediane();
      const sautees = sauteesFenetre;
      debutFenetre = maintenant;
      nEcarts = 0;
      sauteesFenetre = 0;
      if (couper.has('adapte')) return;
      const avant = ratioPermis();
      const lente = m > ECART_DESCENDRE || sautees >= SAUTEES_MAX;
      if (lente) {
        bonnesDeSuite = 0;
        tenuesDeSuite = 0;
        // Cette définition a échoué : on n'y revient pas avant une minute.
        echec = { valeur: definition, depuis: maintenant };
        definition = Math.max(DEFINITION_MIN, definition * 0.85);
      } else {
        tenuesDeSuite++;
        if (tenuesDeSuite === TENUES_POUR_RETENIR) retenirDefinition(niveau, definition);
        if (m < ECART_MONTER && sautees === 0) bonnesDeSuite++;
        else bonnesDeSuite = 0;
        if (bonnesDeSuite >= BONNES_POUR_MONTER) {
          bonnesDeSuite = 0;
          const plafondEchec =
            echec && maintenant - echec.depuis < ATTENTE_ECHEC ? echec.valeur - 0.02 : ratioMax;
          const suivante = Math.min(ratioMax, plafondEchec, definition + PAS_MONTEE);
          if (suivante > definition + 1e-3) {
            definition = suivante;
            tenuesDeSuite = 0;
          }
        }
      }
      if (m <= 28) lentesDeSuite = 0;
      if (lente && m > ECART_DESCENDRE) {
        // Déjà au plus bas, et toujours lent : un cran de niveau, en dernier recours.
        // Quatre secondes d'affilée sous 36 images/s à la plus basse définition : ce n'est
        // plus un à-coup, c'est l'appareil.
        if ((avant <= DEFINITION_MIN + 1e-3 || definition <= DEFINITION_MIN + 1e-3) && m > 28) {
          lentesDeSuite++;
          if (lentesDeSuite >= 8 && !mesureFaite) {
            mesureFaite = true;
            rappels.mesure(1000 / m);
          }
        }
      }
      if (Math.abs(ratioPermis() - avant) > 0.01) ajuster();
    }

    function compter(maintenant: number): void {
      adapter(maintenant);
      if (elements.compteur) {
        imagesCompte++;
        if (maintenant - debutCompte >= 500) {
          const ips = Math.round((imagesCompte * 1000) / (maintenant - debutCompte));
          const n = Math.max(1, imagesCompte);
          elements.compteur.textContent = `${ips} images/s · définition ${ratio.toFixed(2)} · calcul ${(tempsCalcul / n).toFixed(1)} ms · envoi ${(tempsRendu / n).toFixed(1)} ms`;
          debutCompte = maintenant;
          imagesCompte = 0;
          tempsCalcul = 0;
          tempsRendu = 0;
        }
      }
    }

    const tip = new Vector3();
    const projete = new Vector3();
    const couleurTrainee = new Color();
    let bulleEcrite = '';

    function placerBulle(): void {
      const bulle = elements.bulle;
      if (!bulle) return;
      const trace = survolId && survolId !== vise ? traces.get(survolId) : undefined;
      let style = 'hidden';
      if (trace && trace.presence > 0.3) {
        projete.set(trace.centre.x, trace.centre.y + ECHELLE + 0.3, trace.centre.z).project(camera);
        if (projete.z > -1 && projete.z < 1) {
          const x = ((projete.x + 1) / 2) * l;
          const y = ((1 - projete.y) / 2) * h;
          style = `translate3d(${x.toFixed(0)}px, ${y.toFixed(0)}px, 0) translate(-50%, -100%)`;
        }
      }
      if (style === bulleEcrite) return;
      bulleEcrite = style;
      if (style === 'hidden') {
        bulle.style.opacity = '0';
      } else {
        bulle.style.transform = style;
        bulle.style.opacity = '1';
      }
    }

    // La progression de l'appui maintenu, pour l'anneau près du pointeur et le bouton du
    // cartel : une variable CSS, écrite seulement quand elle change.
    let poseEcrite = '';
    function publierPose(): void {
      const enCours = pose && pose.phase !== 'retour';
      const valeur =
        enCours && pose
          ? Math.min(1, (pose.part - pose.depart) / Math.max(0.01, 1 - pose.depart)).toFixed(2)
          : '';
      const anneau = elements.anneau;
      const auPointeur = enCours && appui?.pose;
      const cle = `${valeur}|${auPointeur ? `${appui?.dernierX},${appui?.dernierY}` : ''}`;
      if (cle === poseEcrite) return;
      poseEcrite = cle;
      const racine = document.documentElement.style;
      if (valeur) racine.setProperty('--pose', valeur);
      else racine.removeProperty('--pose');
      if (!anneau) return;
      if (auPointeur && appui) {
        anneau.style.transform = `translate3d(${appui.dernierX}px, ${appui.dernierY}px, 0)`;
        anneau.style.opacity = '1';
      } else {
        anneau.style.opacity = '0';
      }
    }

    function animer(dt: number, t: number, maintenant: number): void {
      const ecoule = t - debutScene;
      const a = reduit ? 1 : amortir(2.6, dt);

      // L'inertie du geste.
      if (!appui) {
        if (vitesseVoyage !== 0 && !reduit) {
          ({ voyage, vitesse: vitesseVoyage } = glisser(voyage, vitesseVoyage, dt, bornesVoyage));
        }
      }

      // La caméra.
      defilLisse += (defil - defilLisse) * (reduit ? 1 : amortir(6, dt));
      zoomLisse += (zoom - zoomLisse) * (reduit ? 1 : amortir(6, dt));
      // Les portes et le bâtiment, pendant l'entrée ou la sortie.
      if (transition) {
        const age = t - transition.debut;
        const e =
          transition.sens === 'entree'
            ? etatEntree(age, transition.depart)
            : etatSortie(age, transition.depart);
        portes = e.portes;
        coque = e.coque;
        if (e.fini) {
          transition = null;
          passage = -1;
        }
        appliquerMusee();
      }
      viserObjectif(t);
      if (sauter) {
        sauter = false;
        cam.cible.copy(objectif.cible);
        cam.distance = objectif.distance;
        cam.tangage = objectif.tangage;
        cam.lacet = objectif.lacet;
        cam.decalage = objectif.decalage;
      }
      if (!fige) {
        cam.cible.lerp(objectif.cible, a);
        cam.distance += (objectif.distance - cam.distance) * a;
        cam.tangage += (objectif.tangage - cam.tangage) * a;
        cam.lacet += (objectif.lacet - cam.lacet) * a;
        cam.decalage += (objectif.decalage - cam.decalage) * a;
      }
      appliquerDecalage();
      const cosT = Math.cos(cam.tangage);
      camera.position.set(
        cam.cible.x + cam.distance * Math.sin(cam.lacet) * cosT,
        cam.cible.y + cam.distance * Math.sin(cam.tangage),
        cam.cible.z + cam.distance * Math.cos(cam.lacet) * cosT,
      );
      camera.lookAt(cam.cible);
      brouillard.density = 0.5 / (cam.distance + 8);

      eclat += (eclatCible - eclat) * amortir(1.5, dt);
      flash *= Math.exp(-dt * 3);

      // Les galeries : celle du premier plan en pleine lumière, les autres en demi-lumière.
      const uneSeule = diorama || l / Math.max(1, h) < 0.8;
      for (const [salle, galerie] of galeries) {
        let voulue = salle === salleCourante ? 1 : uneSeule ? 0 : 0.5;
        if (vise) voulue *= 0.3;
        const p = (presenceAllee.get(salle) ?? 0) + (voulue - (presenceAllee.get(salle) ?? 0)) * a;
        presenceAllee.set(salle, p);
        // Le bâtiment reste visible même éteint : c'est l'architecture, pas un souvenir.
        const lumiere = Math.min(1, 0.35 + p * 0.65);
        for (const { matiere, pleine } of galerie.matieres) matiere.opacity = pleine * lumiere;
        for (const { matiere, pleine, piliers } of galerie.arches) {
          let d = Number.POSITIVE_INFINITY;
          for (const pilier of piliers) {
            d = Math.min(d, camera.position.distanceTo(pilier));
          }
          matiere.opacity = pleine * lumiere * limiter((d - 3) / 5, 0, 1);
        }
        galerie.batiment.visible = !uneSeule || salle === salleCourante;
      }
      if (!reduit) {
        const [or, cyan] = emblemes;
        if (or) or.rotation.y = t * 0.25;
        if (cyan) cyan.rotation.y = t * 0.25 + Math.PI / 2;
      }

      // Un trait qui s'éteint (changement de salle) ne garde pas le survol.
      if (survolId && (traces.get(survolId)?.presence ?? 0) < 0.3 && !appui) changerSurvol(null);

      // La pose longue.
      if (pose) {
        const trace = traces.get(pose.id);
        if (!trace) {
          pose = null;
        } else if (pose.phase === 'monte') {
          pose.part = Math.min(1, pose.part + dt * pose.vitesse);
          if (!reduit) emettre(trace, pose.part, 3);
          if (pose.part >= 1) {
            pose.phase = 'tenu';
            rappels.poseFinie(pose.id);
          }
        } else if (pose.phase === 'retour') {
          pose.part += (trace.partReelle - pose.part) * amortir(5, dt);
          if (Math.abs(pose.part - trace.partReelle) < 0.004) {
            trace.part = trace.partReelle;
            pose = null;
          }
        } else if (!reduit && Math.random() < 0.3) {
          emettre(trace, 1, 1);
        }
      }

      publierPose();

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
        const montre = trace.presence > 0.01;
        trace.groupe.visible = montre;
        trace.groupeHalo.visible = montre;
        trace.flaque.visible = montre;
        if (trace.reflet) trace.reflet.visible = montre;
        // Le socle reste en place même quand le souvenir s'éteint : la vitrine attend.
        const galerieVisible = galeries.get(trace.salle)?.batiment.visible ?? true;
        trace.socle.visible = galerieVisible && (proche > 0.05 || trace.id === vise);
        trace.lisere.opacity =
          (0.12 + 0.5 * trace.presence * (0.3 + 0.7 * trace.partReelle)) * (1 + trace.survol);
        if (!montre) continue;

        const enPose = pose?.id === trace.id ? pose : null;
        const apparu = reduit ? 1 : limiter((ecoule - trace.retard) / 1.1, 0, 1);
        if (enPose) {
          trace.part = enPose.part;
        } else if (apparu > 0) {
          trace.part += (trace.partReelle - trace.part) * (reduit ? 1 : amortir(2.2, dt));
        }
        const p = limiter(trace.part, PART_MIN, 1);
        trace.tube.geometry.setDrawRange(
          0,
          Math.max(1, Math.round(p * trace.segments)) * RADIAUX[niveau] * 6,
        );
        trace.halo.geometry.setDrawRange(
          0,
          Math.max(1, Math.round(p * trace.segmentsHalo)) * RADIAUX_HALO * 6,
        );

        const viseIci = trace.id === survolId || trace.id === vise ? 1 : 0;
        trace.survol += (viseIci - trace.survol) * amortir(7, dt);
        trace.frisson *= Math.exp(-dt * 2.4);
        const souffle = reduit
          ? 1
          : 1 +
            (0.08 + 0.12 * trace.survol) *
              Math.sin(t * (0.45 + 1.4 * trace.survol) + trace.phase * Math.PI * 2);
        const vigueur =
          (0.55 + 0.45 * trace.partReelle) *
          souffle *
          eclat *
          (1 + 0.4 * trace.survol + 0.9 * trace.frisson + flash * 0.3) *
          (0.2 + 0.8 * apparu) *
          trace.presence;
        trace.tube.material.color.copy(trace.couleur).multiplyScalar(Math.min(1.25, vigueur));
        // Le halo suit la lumière du trait ; un trait voilé rayonne moins.
        trace.halo.material.color
          .copy(trace.couleur)
          .multiplyScalar(vigueur * trace.presence * (0.35 + 0.65 * trace.partReelle) * 0.55);
        if (trace.matiereReflet) {
          trace.matiereReflet.color.copy(trace.couleur).multiplyScalar(Math.min(1, vigueur));
        }
        trace.flaque.material.color.copy(trace.couleur);
        trace.flaque.material.opacity =
          (0.14 * limiter((trace.partReelle - 0.2) / 0.8, 0, 1) * souffle * eclat +
            0.3 * trace.frisson) *
          apparu *
          trace.presence;

        // Le trait approché se tourne un peu vers le pointeur.
        let tourneVoulu = 0;
        if (!reduit && pointeurActif && trace.survol > 0.01) {
          projete.copy(trace.centre).project(camera);
          tourneVoulu = limiter((pointeur.x - projete.x) * 1.2, -0.35, 0.35) * trace.survol;
        }
        trace.tourne += (tourneVoulu - trace.tourne) * amortir(5, dt);

        // Le frisson d'une onde ; le tremblement d'un souvenir presque effacé.
        let jx = 0;
        let jy = 0;
        if (!reduit) {
          const tremble = trace.partReelle < 0.35 ? 0.012 : 0;
          const ampleur = 0.035 * trace.frisson + tremble;
          if (ampleur > 0.0005) {
            jx = Math.sin(t * 37 + trace.phase * 9) * ampleur;
            jy = Math.sin(t * 43 + trace.phase * 5) * ampleur;
          }
        }
        trace.groupe.position.set(trace.place.x + jx, trace.place.y + jy, trace.place.z);
        // Chaque trait fait face au regard, même quand la galerie fuit en biais.
        const face = trace.angle + faceAuRegard(cam.lacet - trace.angle) + trace.tourne;
        trace.groupe.rotation.y = face;
        trace.groupeHalo.position.copy(trace.groupe.position);
        trace.groupeHalo.rotation.y = face;
        if (trace.reflet) trace.reflet.rotation.y = face;

        mettreEclats(trace, p, t, apparu);
      }

      // Les étincelles.
      if (etincellesVivantes) {
        let vivantes = false;
        for (let i = 0; i < N_ETINCELLES; i++) {
          const vie = etincellesVie[i] ?? 0;
          const k = i * 3;
          if (vie <= 0) {
            etincellesCouleur[k] = 0;
            etincellesCouleur[k + 1] = 0;
            etincellesCouleur[k + 2] = 0;
            continue;
          }
          vivantes = true;
          const reste = Math.max(0, vie - dt);
          etincellesVie[i] = reste;
          const vx = (etincellesVitesse[k] ?? 0) * 0.97;
          const vy = ((etincellesVitesse[k + 1] ?? 0) - 0.7 * dt) * 0.97;
          const vz = (etincellesVitesse[k + 2] ?? 0) * 0.97;
          etincellesVitesse[k] = vx;
          etincellesVitesse[k + 1] = vy;
          etincellesVitesse[k + 2] = vz;
          etincellesPos[k] = (etincellesPos[k] ?? 0) + vx * dt;
          etincellesPos[k + 1] = (etincellesPos[k + 1] ?? 0) + vy * dt;
          etincellesPos[k + 2] = (etincellesPos[k + 2] ?? 0) + vz * dt;
          const f = reste / (etincellesVieMax[i] ?? 1);
          etincellesCouleur[k] = f * 1.4;
          etincellesCouleur[k + 1] = f * 1.25;
          etincellesCouleur[k + 2] = f * 0.95;
        }
        const attrs = geoEtincelles.attributes;
        if (attrs.position) attrs.position.needsUpdate = true;
        if (attrs.color) attrs.color.needsUpdate = true;
        etincellesVivantes = vivantes;
      }

      // Les ondes.
      for (const anneau of anneaux) {
        if (!anneau.actif) continue;
        const age = t - anneau.debut;
        if (age > 2.6) {
          anneau.actif = false;
          anneau.maille.visible = false;
          continue;
        }
        const r = 0.3 + age * 9;
        anneau.maille.scale.setScalar(r);
        anneau.maille.material.opacity = 0.9 * (1 - age / 2.6) ** 1.6;
        for (const autre of traces.values()) {
          if (anneau.touches.has(autre.id)) continue;
          const d = Math.hypot(autre.place.x - anneau.origine.x, autre.place.z - anneau.origine.z);
          if (r >= d) {
            anneau.touches.add(autre.id);
            autre.frisson = Math.max(autre.frisson, 0.85 * (1 - d / 30));
          }
        }
      }

      // Le ciel suit la caméra : il est à l'infini.
      ciel.position.copy(camera.position);
      etoiles.position.copy(camera.position);
      const horloge = ambiance.anime ? t : 0;
      uEtoiles.temps.value = horloge;
      // Un souvenir ouvert : la poussière baisse sa lumière, le trait reste seul en scène.
      lumiereAmbiance += ((vise ? 0.45 : 1) - lumiereAmbiance) * a;
      for (let i = 0; i < N_ONDES_POUSSIERE; i++) {
        const onde = ondesPoussiere[i];
        const debut = debutsOndes[i] ?? -1;
        if (!onde) continue;
        const age = debut < 0 ? 99 : t - debut;
        onde.z = age;
        onde.w = age < 7 ? (1 - age / 7) ** 1.5 : 0;
      }
      uPoussiere.horloge.value = horloge;
      uPoussiere.brume.value = brouillard.density;
      uPoussiere.lumiere.value = lumiereAmbiance;

      placerBulle();
      dessinerTrainee(dt, maintenant);
    }

    function emettre(trace: Trace, part: number, nombre: number): void {
      trace.courbe.getPointAt(limiter(part, 0, 1), tip);
      trace.groupe.updateMatrixWorld();
      trace.groupe.localToWorld(tip);
      etincellesVivantes = true;
      for (let n = 0; n < nombre; n++) {
        const i = prochaineEtincelle;
        prochaineEtincelle = (prochaineEtincelle + 1) % N_ETINCELLES;
        const k = i * 3;
        etincellesPos[k] = tip.x;
        etincellesPos[k + 1] = tip.y;
        etincellesPos[k + 2] = tip.z;
        const a = Math.random() * Math.PI * 2;
        const b = Math.acos(2 * Math.random() - 1);
        const v = 0.4 + Math.random() * 0.9;
        etincellesVitesse[k] = Math.sin(b) * Math.cos(a) * v;
        etincellesVitesse[k + 1] = Math.cos(b) * v + 0.3;
        etincellesVitesse[k + 2] = Math.sin(b) * Math.sin(a) * v;
        const vie = 0.45 + Math.random() * 0.45;
        etincellesVie[i] = vie;
        etincellesVieMax[i] = vie;
      }
    }

    function mettreEclats(trace: Trace, p: number, t: number, apparu: number): void {
      const geo = trace.eclats.geometry;
      const positions = geo.attributes.position;
      const couleurs = geo.attributes.color;
      if (!positions || !couleurs) return;
      const efface = 1 - p;
      if (efface < 0.04) {
        geo.setDrawRange(0, 0);
        return;
      }
      const n = Math.min(N_ECLATS, Math.max(3, Math.round(N_ECLATS * efface * 1.5)));
      geo.setDrawRange(0, n);
      if (Math.abs(p - trace.partEclats) > 0.02) {
        trace.partEclats = p;
        for (let i = 0; i < n; i++) {
          // Les points se raréfient vers la fin : ce qui part le plus loin est ce qu'on a oublié en premier.
          const relatif = ((i + 0.5) / n) ** 1.35;
          trace.eclatsRelatif[i] = relatif;
          trace.courbe.getPointAt(limiter(p + efface * relatif, 0, 1), tip);
          trace.eclatsBase[i * 3] = tip.x;
          trace.eclatsBase[i * 3 + 1] = tip.y;
          trace.eclatsBase[i * 3 + 2] = tip.z;
        }
      }
      const tableauPos = positions.array as Float32Array;
      const tableauCouleur = couleurs.array as Float32Array;
      for (let i = 0; i < n; i++) {
        const relatif = trace.eclatsRelatif[i] ?? 0;
        // Chaque point dérive lentement, s'éloigne, puis revient : l'effacement vit.
        const derive = reduit ? 0.6 : 0.5 + 0.5 * Math.sin(t * 0.5 + i * 1.7 + trace.phase * 6);
        const loin = (0.4 + 2.6 * relatif) * derive;
        for (let c = 0; c < 3; c++) {
          tableauPos[i * 3 + c] =
            (trace.eclatsBase[i * 3 + c] ?? 0) + (trace.eclatsDirections[i * 3 + c] ?? 0) * loin;
        }
        const force = (1 - relatif) ** 1.2 * 0.95 * eclat * apparu * trace.presence;
        tableauCouleur[i * 3] = trace.couleur.r * force;
        tableauCouleur[i * 3 + 1] = trace.couleur.g * force;
        tableauCouleur[i * 3 + 2] = trace.couleur.b * force;
      }
      positions.needsUpdate = true;
      couleurs.needsUpdate = true;
    }

    function dessinerTrainee(dt: number, maintenant: number): void {
      if (!trainee) return;
      const ctx = trainee;
      if (!traineeVide) {
        // La lumière s'éteint lentement : il en reste 4 % après une seconde et demie.
        ctx.globalCompositeOperation = 'destination-out';
        ctx.fillStyle = `rgba(0,0,0,${(1 - 0.04 ** (dt / 1.5)).toFixed(4)})`;
        ctx.fillRect(0, 0, l, h);
        // Le fondu laisse un voile qui ne s'en va jamais tout à fait : on l'efface net.
        if (maintenant - dernierTrait > 2600) {
          ctx.clearRect(0, 0, l, h);
          traineeVide = true;
        }
      }
      if (segmentsTrainee.length === 0) return;
      traineeVide = false;
      ctx.globalCompositeOperation = 'lighter';
      ctx.lineCap = 'round';
      const c = couleurTrainee;
      for (const [debut, fin] of segmentsTrainee) {
        // À gauche l'or d'hier, à droite le cyan de demain : la traînée suit le temps du musée.
        c.copy(LUEUR).lerp(AURORE, limiter((fin.x / l - 0.3) / 0.4, 0, 1));
        const teinte = `${Math.round(c.r * 255)},${Math.round(c.g * 255)},${Math.round(c.b * 255)}`;
        ctx.beginPath();
        ctx.moveTo(debut.x, debut.y);
        ctx.lineTo(fin.x, fin.y);
        // Trois passes de largeur décroissante font la lueur, sans `shadowBlur`, qui coûte cher.
        ctx.strokeStyle = `rgba(${teinte},0.14)`;
        ctx.lineWidth = 22;
        ctx.stroke();
        ctx.strokeStyle = `rgba(${teinte},0.4)`;
        ctx.lineWidth = 9;
        ctx.stroke();
        ctx.strokeStyle = 'rgba(255,250,235,0.95)';
        ctx.lineWidth = 2.2;
        ctx.stroke();
      }
      segmentsTrainee.length = 0;
    }

    // ---------- Ce que la page peut demander ----------

    const api: Scene = {
      parts(parts) {
        for (const trace of traces.values()) {
          const v = parts[trace.id];
          if (typeof v !== 'number' || !Number.isFinite(v)) continue;
          const nouvelle = limiter(v, 0, 1);
          if (Math.abs(nouvelle - trace.partReelle) < 1e-4) continue;
          trace.partReelle = nouvelle;
          teinter(trace);
        }
      },
      viser(id) {
        fige = false;
        // Dehors, le souvenir attend : l'adresse fait entrer, et la caméra le rejoint alors.
        if (id) couperPassage();
        if (pose && pose.id !== id && pose.phase === 'monte') pose.phase = 'retour';
        const trace = id ? traces.get(id) : undefined;
        if (trace) {
          if (trace.salle !== salleCourante) api.recadrer();
          salleCourante = trace.salle;
          vise = trace.id;
        } else {
          vise = null;
        }
      },
      salle(id) {
        fige = false;
        if (!rangs.has(id)) return;
        couperPassage();
        if (pose && pose.phase === 'monte') pose.phase = 'retour';
        // Une autre salle repart toujours du cadrage propre, même au milieu d'un geste.
        if (id !== salleCourante) api.recadrer();
        salleCourante = id;
        vise = null;
      },
      recadrer() {
        fige = false;
        couperPassage();
        // Retour de face par le plus court chemin, même après plusieurs tours.
        cam.lacet += raccourcir(lacetUtil) - lacetUtil;
        lacetUtil = 0;
        tangageUtil = 0;
        vitesseVoyage = 0;
        voyage = 0;
        zoom = 1;
        zoomDehors = 1;
      },
      zoomer(pas) {
        fige = false;
        if (dehors) {
          // Dehors, s'approcher mène aux portes ; tout près, elles s'ouvrent.
          zoomDehors = limiter(zoomDehors * (1 + pas), 0.3, 1.5);
          if (zoomDehors < 0.5) {
            entrerDans(false);
            rappels.porte(true);
          }
          return;
        }
        couperPassage();
        zoom = limiter(zoom * (1 + pas), ZOOM_MIN, ZOOM_MAX);
      },
      allerA(annee) {
        fige = false;
        entrerSeul();
        const allee = dispo.allees.find((a) => a.salle === salleCourante);
        if (!allee || allee.souvenirs.length === 0) return;
        voyage = abscisse(annee) - (allee.xMin + allee.xMax) / 2;
      },
      voyager(annees) {
        fige = false;
        entrerSeul();
        voyage += annees * UNITE_ANNEE;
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
        const trace = traces.get(vise);
        if (!trace) return -1;
        // Un trait déjà net se reprend sur sa dernière part : le geste reste visible.
        const depart = Math.min(pose?.part ?? trace.part, 0.9);
        const reste = 1 - depart;
        pose = {
          id: trace.id,
          part: depart,
          depart,
          debut: performance.now(),
          vitesse: reste / Math.max(1.1, reste * 2.8),
          phase: 'monte',
        };
        return 0;
      },
      finPose(reussie) {
        if (pose?.phase !== 'tenu') return;
        const trace = traces.get(pose.id);
        if (reussie && trace) {
          trace.partReelle = 1;
          trace.part = 1;
          teinter(trace);
          pose = null;
        } else {
          pose.phase = 'retour';
        }
      },
      onde(id) {
        const trace = traces.get(id);
        if (!trace) return;
        trace.frisson = 1;
        eclatCible = Math.min(1.4, eclatCible + 0.08);
        if (reduit) return;
        flash = 1;
        const anneau = anneaux.find((x) => !x.actif) ?? anneaux[0];
        if (!anneau) return;
        anneau.actif = true;
        anneau.debut = performance.now() / 1000;
        anneau.origine.set(trace.place.x, 0.03, trace.place.z);
        anneau.maille.position.copy(anneau.origine);
        anneau.maille.material.color.copy(trace.couleur);
        anneau.maille.visible = true;
        anneau.touches = new Set([id]);
        // La poussière se réveille autour du souvenir, et l'onde la traverse.
        let libre = 0;
        for (let i = 1; i < N_ONDES_POUSSIERE; i++) {
          if ((debutsOndes[i] ?? 0) < (debutsOndes[libre] ?? 0)) libre = i;
        }
        debutsOndes[libre] = anneau.debut;
        ondesPoussiere[libre]?.set(trace.place.x, trace.place.z, 0, 1);
      },
      figer(actif) {
        fige = actif;
      },
      // L'ancienne rotonde suit l'adresse, de cadrage en cadrage : pas de chemin à suivre.
      guider() {},
      entrer(coupe) {
        fige = false;
        entrerDans(coupe);
      },
      sortir() {
        if (dehors) return;
        fige = false;
        dehors = true;
        passage = -1;
        vise = null;
        lacetUtil = 0;
        tangageUtil = 0;
        zoomDehors = 1;
        if (reduit) {
          transition = null;
          portes = 0;
          coque = 1;
          sauter = true;
          appliquerMusee();
        } else {
          transition = {
            sens: 'sortie',
            debut: performance.now() / 1000,
            depart: { portes, coque },
          };
        }
      },
      zone(haut, bas) {
        zoneHaut = haut;
        zoneBas = bas;
      },
      defilement(p) {
        defil = limiter(p, 0, 1.5);
      },
      visible(v) {
        visibleEcran = v;
        if (!v) {
          changerSurvol(null);
          if (trainee) {
            trainee.clearRect(0, 0, l, h);
            traineeVide = true;
          }
          dernierEchantillon = null;
        }
        boucler();
      },
      async preparer() {
        try {
          await renderer.compileAsync(scene, camera);
          await renderer.compileAsync(sceneHalo, camera);
          quad.material = flou;
          await renderer.compileAsync(scenePlate, cameraPlate);
          quad.material = ajout;
          await renderer.compileAsync(scenePlate, cameraPlate);
        } catch {
          // Sans compilation anticipée, les shaders se compileront à la première image.
        }
        if (detruite) return;
        rendre();
        // L'arrivée commence maintenant ; la mesure, une seconde plus tard.
        debutScene = -1;
        prete = true;
        debutCompteMesure = performance.now() + 1000;
      },
      detruire: liberer,
    };

    // Arrivée : la caméra part de plus loin et de plus haut, puis s'approche.
    viserObjectif(0);
    cam.cible.copy(objectif.cible);
    cam.lacet = objectif.lacet;
    cam.decalage = objectif.decalage;
    cam.distance = reduit ? objectif.distance : objectif.distance * 1.5;
    cam.tangage = reduit ? objectif.tangage : objectif.tangage + 0.25;

    // Pour les essais de fluidité (`?mesure=1` seulement) : la scène, à portée de la console.
    if (elements.compteur) {
      /**
       * Le banc : `n` images calculées et rendues d'affilée, puis une seule attente de la
       * fin du travail (lecture d'un pixel), dont la latence propre est mesurée à vide et
       * retranchée. Rend la durée moyenne d'une image en millisecondes : le coût réel, même
       * quand le navigateur bride les images d'une fenêtre cachée.
       */
      const banc = (n = 240): number => {
        const gl = renderer.getContext();
        const pixel = new Uint8Array(4);
        const attendre = () => gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
        attendre();
        let depart = performance.now();
        attendre();
        const latence = performance.now() - depart;
        depart = performance.now();
        for (let i = 0; i < n; i++) {
          const maintenant = depart + i * 16.7;
          animer(1 / 60, maintenant / 1000, maintenant);
          rendre();
        }
        attendre();
        return Math.max(0, performance.now() - depart - latence) / n;
      };
      (window as unknown as { __scene3d?: unknown }).__scene3d = {
        scene,
        sceneHalo,
        renderer,
        banc,
        // Ce que la carte a permis : bloom, anticrénelage, nébuleuse en demi-flottants.
        rendu: {
          bloom: composeur !== null,
          echantillons: cibleScene?.samples ?? 0,
          nebuleuse: cibleNebuleuse.texture.type === HalfFloatType ? 'demi-flottant' : 'octets',
        },
        onde: (id: string) => api.onde(id),
        parts: (parts: Readonly<Record<string, number>>) => api.parts(parts),
      };
    }

    boucler();
    return api;
  }
}
