import { describe, expect, it } from 'vitest';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  ALLEE,
  BANCS_ALLEE,
  CYPRES_PARVIS,
  DEMI_LARGEUR,
  DEPART_DEDANS,
  DEPART_DEHORS,
  disposer,
  ESCALIER_HAUT,
  ETAGE,
  MUR_VESTIBULE,
  marcher,
  obstaclesDehors,
  PALIER,
  PASSERELLES,
  type Position,
  RAMBARDE,
  RETOURS,
  sol,
  X_ATRIUM,
  X_BALCON,
  X_CYPRES_PARVIS,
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

  it("monte l'escalier d'honneur jusqu'au premier, puis au second", () => {
    // La volée centrale mène au palier ; de chaque bout, une volée revient vers l'entrée
    // jusqu'au premier.
    const zp = (PALIER.z0 + PALIER.z1) / 2;
    const palier = trajet({ x: 0, y: 0, z: -45 }, 0, zp);
    expect(palier.y).toBe(PALIER.y);
    const xr = (RETOURS.x0 + RETOURS.x1) / 2;
    for (const signe of [-1, 1]) {
      const bout = trajet(palier, signe * xr, zp);
      expect(bout.y).toBe(PALIER.y);
      expect(trajet(bout, signe * xr, RETOURS.zHaut + 2).y).toBe(ETAGE);
    }
    const xAile = -(X_ATRIUM + 2);
    const arrivee = trajet(trajet(palier, -xr, zp), -xr, RETOURS.zHaut + 2);
    const premier = trajet(arrivee, xAile, RETOURS.zHaut + 2);
    const xHaut = (ESCALIER_HAUT.x0 + ESCALIER_HAUT.x1) / 2;
    const passerelle = trajet(trajet(premier, xAile, -70), xHaut, -70);
    expect(passerelle.y).toBe(ETAGE);
    const second = trajet(passerelle, xHaut, -46);
    expect(second.y).toBe(2 * ETAGE);
    // Et l'on redescend par le même chemin.
    const enHaut = trajet(trajet(trajet(second, xHaut, -70), xAile, -70), xAile, RETOURS.zHaut + 2);
    const retour = trajet(trajet(trajet(enHaut, -xr, RETOURS.zHaut + 2), -xr, zp), 0, zp);
    expect(retour.y).toBe(PALIER.y);
    expect(trajet(retour, 0, -45).y).toBe(0);
  });

  it("ne tombe pas du balcon du premier dans la trémie de l'escalier", () => {
    // Par le fond, la trémie de la volée de retour : on s'arrête au bord.
    const arret = trajet({ x: -8, y: ETAGE, z: -70 }, -8, -50);
    expect(arret.y).toBe(ETAGE);
    expect(arret.z).toBeLessThan(PALIER.z0);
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

  it("fait le tour du musée par l'allée, sans entrer par les murs", () => {
    const x = (ALLEE.x0 + ALLEE.x1) / 2;
    const z = (ALLEE.zMur + ALLEE.zFin) / 2;
    // Du parvis, le long de l'aile droite, derrière le fond, le long de l'aile gauche, et retour.
    let p: Position = DEPART_DEHORS;
    for (const [vx, vz] of [
      [x, DEPART_DEHORS.z],
      [x, z],
      [-x, z],
      [-x, DEPART_DEHORS.z],
      [0, DEPART_DEHORS.z],
    ] as const) {
      p = trajet(p, vx, vz, false);
      expect(Math.hypot(p.x - vx, p.z - vz)).toBeLessThan(1.5);
      expect(p.y).toBe(Y_PARVIS);
    }
    // Depuis l'allée, ni l'aile ni le fond ne s'ouvrent.
    expect(trajet({ x, y: Y_PARVIS, z: -30 }, 0, -30).x).toBeGreaterThan(DEMI_LARGEUR);
    expect(trajet({ x: 0, y: Y_PARVIS, z }, 0, -30).z).toBeLessThan(Z_FOND);
  });

  it("laisse les cyprès des angles hors du chemin, et contourne les bancs de l'allée", () => {
    // Les cyprès des angles du parvis, sur la pelouse : aucun pied de chemin sous eux.
    expect(X_CYPRES_PARVIS - 1.2).toBeGreaterThan(ALLEE.x1);
    for (const signe of [-1, 1]) {
      for (const z of CYPRES_PARVIS) {
        expect(sol(signe * X_CYPRES_PARVIS, z, Y_PARVIS, false)).toBeNull();
      }
    }
    const banc = obstaclesDehors().find((o) => o.z === BANCS_ALLEE[0]);
    if (!banc) throw new Error('pas de banc');
    // Le long de l'allée, droit sur le banc : on le contourne et l'on passe.
    const x = banc.x - Math.sign(banc.x);
    const arrivee = trajet({ x, y: Y_PARVIS, z: banc.z + 6 }, x, banc.z - 6, false);
    expect(arrivee.z).toBeCloseTo(banc.z - 6);
    // Sur le chemin, jamais dans le banc.
    let p: Position = { x, y: Y_PARVIS, z: banc.z + 6 };
    for (let i = 0; i < 60; i++) {
      p = marcher(p, x, p.z - 0.2, false);
      expect(Math.hypot(p.x - banc.x, p.z - banc.z)).toBeGreaterThanOrEqual(banc.r - 1e-9);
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
