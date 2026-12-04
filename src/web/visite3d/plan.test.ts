import { describe, expect, it } from 'vitest';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  DEMI_LARGEUR,
  DEPART_DEDANS,
  DEPART_DEHORS,
  disposer,
  ESCALIER_BAS,
  ESCALIER_HAUT,
  ETAGE,
  MUR_VESTIBULE,
  marcher,
  PASSERELLES,
  type Position,
  RAMBARDE,
  sol,
  X_BALCON,
  Y_PARVIS,
  Z_FOND,
  Z_VESTIBULE,
} from './plan.ts';

/** Marche en ligne droite, pas à pas, et rend où l'on arrive. */
function trajet(depart: Position, x: number, z: number, portes = true): Position {
  // Des pas de vingt centimètres au plus, depuis là où l'on est vraiment.
  let p = depart;
  for (let i = 0; i < 2000; i++) {
    const dx = x - p.x;
    const dz = z - p.z;
    const d = Math.hypot(dx, dz);
    if (d < 1e-3) break;
    const k = Math.min(1, 0.2 / d);
    const suivant = marcher(p, p.x + dx * k, p.z + dz * k, portes);
    if (suivant.x === p.x && suivant.z === p.z) break;
    p = suivant;
  }
  return p;
}

describe("le plan de l'édifice", () => {
  it('pose le visiteur sur le parvis, puis dans le vestibule', () => {
    expect(sol(DEPART_DEHORS.x, DEPART_DEHORS.z, DEPART_DEHORS.y, false)).toBe(Y_PARVIS);
    expect(sol(DEPART_DEDANS.x, DEPART_DEDANS.z, DEPART_DEDANS.y, false)).toBe(0);
  });

  it("monte l'escalier monumental et passe les portes ouvertes, pas les portes closes", () => {
    const close = trajet(DEPART_DEHORS, 0, -6, false);
    expect(close.z).toBeGreaterThan(0);
    expect(close.y).toBe(0);
    const ouverte = trajet(DEPART_DEHORS, 0, -6, true);
    expect(ouverte.z).toBeCloseTo(-6);
    expect(ouverte.y).toBe(0);
  });

  it('monte au premier puis au second par les deux escaliers', () => {
    const xBas = (ESCALIER_BAS.x0 + ESCALIER_BAS.x1) / 2;
    const premier = trajet({ x: xBas, y: 0, z: -45 }, xBas, -70);
    expect(premier.y).toBe(ETAGE);
    const xHaut = (ESCALIER_HAUT.x0 + ESCALIER_HAUT.x1) / 2;
    const palier = trajet(premier, xHaut, -70);
    expect(palier.y).toBe(ETAGE);
    const second = trajet(palier, xHaut, -46);
    expect(second.y).toBe(2 * ETAGE);
    // Et l'on redescend par le même chemin.
    const retour = trajet(trajet(second, xHaut, -70), xBas, -70);
    expect(trajet(retour, xBas, -45).y).toBe(0);
  });

  it("ne laisse pas tomber dans l'atrium, ni sortir par les murs", () => {
    const balcon = { x: X_BALCON + 2, y: ETAGE, z: -30 };
    expect(trajet(balcon, 0, -30).x).toBeGreaterThanOrEqual(X_BALCON);
    const mur = trajet({ x: 0, y: 0, z: -30 }, DEMI_LARGEUR + 5, -30);
    expect(mur.x).toBeLessThan(DEMI_LARGEUR);
    expect(trajet({ x: 0, y: 0, z: -30 }, 0, Z_FOND - 5).z).toBeGreaterThan(Z_FOND);
  });

  it('ne traverse ni les rambardes ni le mur du vestibule, mais passe par les passerelles', () => {
    // Au premier, la passerelle du fond mène aux deux ailes.
    const droite = trajet({ x: 0, y: ETAGE, z: -75 }, 15, -75);
    expect(droite.x).toBeCloseTo(15);
    expect(droite.y).toBe(ETAGE);
    const gauche = trajet({ x: 0, y: ETAGE, z: -75 }, -15, -75);
    expect(gauche.x).toBeCloseTo(-15);
    // Au second, la passerelle du débouché aussi ; ailleurs, la rambarde arrête.
    const z2 = (PASSERELLES[1].z0 + PASSERELLES[1].z1) / 2;
    expect(trajet({ x: 15, y: 2 * ETAGE, z: z2 }, 0, z2).x).toBeCloseTo(0);
    expect(trajet({ x: 15, y: 2 * ETAGE, z: -30 }, 0, -30).x).toBeGreaterThanOrEqual(
      X_BALCON + RAMBARDE,
    );
    // Le mur du vestibule ferme les ailes, aux étages.
    for (const etage of [1, 2]) {
      const mur = trajet({ x: 15, y: etage * ETAGE, z: -30 }, 15, 5);
      expect(mur.z).toBeLessThan(Z_VESTIBULE - MUR_VESTIBULE);
    }
  });

  it("borne un pas trop long à un mètre, sans s'emballer", () => {
    const loin = marcher({ x: 0, y: 0, z: -30 }, 0, -30 - 1e9, true);
    expect(Math.hypot(loin.x, loin.z + 30)).toBeLessThanOrEqual(1 + 1e-9);
    const juste = marcher({ x: 0, y: 0, z: -30 }, 0, -31.0000000001, true);
    expect(juste.z).toBeGreaterThanOrEqual(-31 - 1e-9);
  });

  it('expose chaque souvenir dans sa salle, sans chevauchement, et sait où se tenir', () => {
    const { ailes, expositions } = disposer(SOUVENIRS, SALLES);
    expect(ailes).toHaveLength(SALLES.length);
    expect(expositions.size).toBe(SOUVENIRS.length);
    for (const aile of ailes) {
      const zs = SOUVENIRS.filter((s) => s.salle === aile.salle)
        .map((s) => expositions.get(s.id)?.z ?? 0)
        .sort((a, b) => b - a);
      for (let i = 1; i < zs.length; i++) {
        expect((zs[i - 1] ?? 0) - (zs[i] ?? 0)).toBeGreaterThan(4);
      }
      expect(sol(aile.arrivee.x, aile.arrivee.z, aile.arrivee.y, true)).toBe(aile.arrivee.y);
    }
    for (const e of expositions.values()) {
      expect(sol(e.regard.x, e.regard.z, e.regard.y, true)).toBe(e.regard.y);
      expect(Math.abs(e.x)).toBeLessThan(DEMI_LARGEUR);
      expect(e.z).toBeGreaterThan(Z_FOND);
    }
  });
});
