import { describe, expect, test } from 'vitest';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import { DUREE_TRAJET, etapesGuidee } from './guide.ts';
import {
  colonnes,
  DEMI_PORTE,
  disposer,
  ESCALIER_BAS,
  type Exposition,
  PALIER,
  RAYON_COLONNE,
  sol,
  X_BALCON,
  YEUX,
} from './plan.ts';
import {
  cheminFin,
  cheminLecture,
  cheminVers,
  minuter,
  type Oeil,
  type Repere,
  travelling,
} from './travelling.ts';

const DISPOSITION = disposer(SOUVENIRS, SALLES);
const ETAPES = etapesGuidee(SOUVENIRS, SALLES);

function expo(id: string | undefined): Exposition {
  const e = id ? DISPOSITION.expositions.get(id) : undefined;
  if (!e) throw new Error(`pas de place pour ${id}`);
  return e;
}

/** Tous les chemins de la visite, dans l'ordre : le premier part du dehors. */
const CHEMINS: { nom: string; reperes: Repere[] }[] = ETAPES.flatMap((etape, rang) => {
  const de = rang > 0 ? expo(ETAPES[rang - 1]?.id) : null;
  const vers = expo(etape.id);
  return [
    { nom: `trajet ${rang}`, reperes: cheminVers(de, vers, 0.3) },
    { nom: `lecture ${rang}`, reperes: cheminLecture(vers, 0.3) },
  ];
});
const dernier = ETAPES.at(-1);
if (dernier) CHEMINS.push({ nom: 'fin', reperes: cheminFin(expo(dernier.id), 0.3) });

/** L'œil, image après image, à soixante images par seconde (ou `parSeconde`). */
function images(reperes: Repere[], parSeconde = 60): Oeil[] {
  const t = travelling(reperes);
  const sortie: Oeil[] = [];
  for (let s = 0; s <= t.duree; s += 1 / parSeconde) sortie.push(t.a(s));
  sortie.push(t.a(t.duree));
  return sortie;
}

function ecartAngle(a: number, b: number): number {
  const tour = 2 * Math.PI;
  const d = (((a - b) % tour) + tour) % tour;
  return Math.min(d, tour - d);
}

describe('la courbe', () => {
  const reperes: Repere[] = [
    { p: { x: 0, y: 0, z: 0 }, vitesse: 1, regard: { lacet: 0, tangage: 0 } },
    { p: { x: 0, y: 0, z: -10 }, vitesse: 4 },
    { p: { x: 10, y: 0, z: -10 }, vitesse: 1, regard: { lacet: -Math.PI / 2, tangage: 0.2 } },
  ];

  test('elle part du premier repère et finit au dernier, avec leur regard', () => {
    const t = travelling(reperes);
    expect(t.a(0)).toMatchObject({ x: 0, y: 0, z: 0, lacet: 0, tangage: 0 });
    const fin = t.a(t.duree);
    expect(fin.x).toBeCloseTo(10);
    expect(fin.z).toBeCloseTo(-10);
    expect(fin.lacet).toBeCloseTo(-Math.PI / 2);
    expect(fin.tangage).toBeCloseTo(0.2);
    // Avant le début et après la fin, on reste au bout.
    expect(t.a(-5)).toEqual(t.a(0));
    expect(t.a(t.duree + 5)).toEqual(fin);
  });

  test('plus vite, plus tôt : la durée suit les vitesses', () => {
    const lente = travelling(reperes.map((r) => ({ ...r, vitesse: 1 }))).duree;
    const vive = travelling(reperes.map((r) => ({ ...r, vitesse: 2 }))).duree;
    expect(vive).toBeCloseTo(lente / 2, 5);
    expect(lente).toBeGreaterThan(20);
  });

  test('un seul repère : on y reste', () => {
    const [premier] = reperes;
    if (!premier) return;
    const t = travelling([premier]);
    expect(t.duree).toBe(0);
    expect(t.a(3)).toMatchObject(premier.p);
  });
});

describe('les chemins de la visite', () => {
  test('aucun saut : d’une image à la suivante, l’œil bouge à peine', () => {
    for (const { nom, reperes } of CHEMINS) {
      const vues = images(reperes);
      for (let i = 1; i < vues.length; i++) {
        const a = vues[i - 1] as Oeil;
        const b = vues[i] as Oeil;
        const pas = Math.hypot(b.x - a.x, b.y - a.y, b.z - a.z);
        expect(pas, `${nom}, image ${i}`).toBeLessThan(0.25);
        expect(ecartAngle(a.lacet, b.lacet), `${nom}, image ${i}`).toBeLessThan(0.08);
        expect(Math.abs(b.tangage - a.tangage), `${nom}, image ${i}`).toBeLessThan(0.05);
      }
    }
  });

  test('chaque chemin reprend là où le précédent s’arrête', () => {
    for (let i = 1; i < CHEMINS.length; i++) {
      const avant = travelling(CHEMINS[i - 1]?.reperes ?? []);
      const apres = travelling(CHEMINS[i]?.reperes ?? []);
      const fin = avant.a(avant.duree);
      const debut = apres.a(0);
      expect(Math.hypot(fin.x - debut.x, fin.y - debut.y, fin.z - debut.z)).toBeLessThan(0.01);
      expect(ecartAngle(fin.lacet, debut.lacet)).toBeLessThan(0.01);
    }
  });

  test('la visite commence dehors, de haut, et passe les portes', () => {
    const vues = images(CHEMINS[0]?.reperes ?? []);
    const [premiere] = vues;
    expect(premiere?.z).toBeGreaterThan(80);
    expect(premiere?.y).toBeGreaterThan(10);
    const seuil = vues.filter((v) => Math.abs(v.z) < 0.6);
    expect(seuil.length).toBeGreaterThan(0);
    for (const v of seuil) {
      expect(Math.abs(v.x)).toBeLessThan(DEMI_PORTE - 1);
      expect(v.y).toBeGreaterThan(1);
    }
  });

  test('jamais à travers une colonne, un plancher, l’escalier ni une passerelle', () => {
    const lesColonnes = colonnes();
    for (const { nom, reperes } of CHEMINS) {
      // Vingt points par seconde : moins de quarante centimètres entre deux.
      for (const v of images(reperes, 20)) {
        if (v.z > -1.2) continue;
        const ici = `${nom} en (${v.x.toFixed(1)}, ${v.y.toFixed(1)}, ${v.z.toFixed(1)})`;
        const etage = Math.round((v.y - YEUX) / 12);
        // Au même niveau qu'une colonne : jamais dedans.
        if (Math.abs(v.y - YEUX - etage * 12) < 10) {
          for (const c of lesColonnes) {
            expect(Math.hypot(v.x - c.x, v.z - c.z), ici).toBeGreaterThan(RAYON_COLONNE + 0.3);
          }
        }
        // Hors du vide de l'atrium, on marche : les pieds sont sur un sol.
        if (Math.abs(v.x) > X_BALCON + 0.6 && !dansLesVolees(v)) {
          expect(sol(v.x, v.z, v.y - YEUX, true), ici).not.toBeNull();
        }
        // Au-dessus de la volée centrale et du palier : la tête au-dessus des marches.
        if (Math.abs(v.x) < ESCALIER_BAS.x1 + 0.5 && v.z < ESCALIER_BAS.zBas + 1) {
          if (v.z > PALIER.z1 - 1) expect(v.y, ici).toBeGreaterThan(marche(v.z) + 1.2);
        }
        // Les passerelles : dessus ou dessous, pas au travers.
        if (Math.abs(v.x) < 6.5 && v.z < -68 && v.z > -87) {
          expect(v.y > 13 || v.y < 11, ici).toBe(true);
        }
        if (Math.abs(v.x) < 6.5 && v.z < -78.5 && v.z > -83.5) {
          expect(v.y > 25 || v.y < 23, ici).toBe(true);
        }
      }
    }
  });

  test('la fin de la visite laisse les pieds sur un sol où marcher', () => {
    const fin = travelling(CHEMINS.at(-1)?.reperes ?? []);
    const v = fin.a(fin.duree);
    expect(sol(v.x, v.z, v.y - YEUX, true)).not.toBeNull();
  });

  test('la lecture finit face au souvenir, au cadrage de la visite libre', () => {
    const e = expo(ETAPES[0]?.id);
    const t = travelling(cheminLecture(e, 0.3));
    const fin = t.a(t.duree);
    expect(fin.x).toBeCloseTo(e.regard.x);
    expect(fin.z).toBeCloseTo(e.regard.z);
    expect(fin.lacet).toBeCloseTo(e.lacet - 0.3);
  });
});

describe('minuter', () => {
  test('chaque trajet dure le temps de son chemin', () => {
    const minutees = minuter(ETAPES, DISPOSITION);
    expect(minutees).toHaveLength(ETAPES.length);
    minutees.forEach((etape, rang) => {
      const de = rang > 0 ? expo(ETAPES[rang - 1]?.id) : null;
      const attendu = Math.round(travelling(cheminVers(de, expo(etape.id))).duree * 1000);
      expect(etape.trajet).toBe(attendu);
      // Ni un saut, ni une traversée interminable.
      expect(etape.trajet).toBeGreaterThan(2000);
      expect(etape.trajet).toBeLessThan(rang === 0 ? 60_000 : 30_000);
    });
  });

  test('un souvenir sans place garde la durée par défaut', () => {
    const [premiere] = ETAPES;
    if (!premiere) return;
    const perdue = { ...premiere, id: 'nulle-part' };
    expect(minuter([perdue], DISPOSITION)[0]?.trajet).toBeUndefined();
    expect(DUREE_TRAJET).toBeGreaterThan(0);
  });
});

/** Les volées latérales de l'escalier d'honneur, entre le palier et le premier étage. */
function dansLesVolees(v: Oeil): boolean {
  return Math.abs(v.x) < 11.2 && v.z < PALIER.z0 + 1 && v.z > PALIER.z1 - 1;
}

/** La hauteur des marches de la volée centrale, puis du palier. */
function marche(z: number): number {
  if (z >= ESCALIER_BAS.zBas) return 0;
  if (z <= ESCALIER_BAS.zHaut) return PALIER.y;
  return (PALIER.y * (ESCALIER_BAS.zBas - z)) / (ESCALIER_BAS.zBas - ESCALIER_BAS.zHaut);
}
