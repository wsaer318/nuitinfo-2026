import { expect, test } from 'vitest';
import { SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  ARRETEE,
  avancer,
  DUREE_HALL,
  DUREE_RETOUR,
  demarrer,
  dureeLecture,
  dureeTotale,
  type Etape,
  entreDansSalle,
  etapesGuidee,
  LECTURE_MAX,
  LECTURE_MIN,
  pause,
  quitter,
  reprendre,
  restant,
  suivant,
  vue,
} from './guide.ts';

const ETAPES = etapesGuidee(SOUVENIRS, SALLES);

function etape(id: string, salle: string, annee: number, cartel = 'x'.repeat(200)): Etape {
  return { id, salle, annee, titre: id, cartel };
}

/** Deux salles : a (2010, 2030), puis b (2008). */
const PETIT = [etape('a1', 'a', 2010), etape('a2', 'a', 2030), etape('b1', 'b', 2008)];

test('le trajet passe par tous les souvenirs, une fois chacun', () => {
  expect(ETAPES).toHaveLength(SOUVENIRS.length);
  expect(new Set(ETAPES.map((e) => e.id)).size).toBe(SOUVENIRS.length);
});

test('salle après salle, dans l’ordre du musée, et de 2006 à 2046 dans chaque salle', () => {
  const ordreSalles = [...new Set(ETAPES.map((e) => e.salle))];
  expect(ordreSalles).toEqual(
    SALLES.filter((s) => SOUVENIRS.some((x) => x.salle === s.id)).map((s) => s.id),
  );
  for (let i = 1; i < ETAPES.length; i++) {
    const avant = ETAPES[i - 1];
    const apres = ETAPES[i];
    if (avant && apres && avant.salle === apres.salle) {
      expect(apres.annee).toBeGreaterThanOrEqual(avant.annee);
    }
  }
});

test('la lecture dure plus longtemps pour un long cartel, entre deux bornes', () => {
  const court = dureeLecture(etape('c', 'a', 2010, 'x'.repeat(10)));
  const moyen = dureeLecture(etape('m', 'a', 2010, 'x'.repeat(250)));
  const long = dureeLecture(etape('l', 'a', 2010, 'x'.repeat(5000)));
  expect(court).toBe(LECTURE_MIN);
  expect(long).toBe(LECTURE_MAX);
  expect(moyen).toBeGreaterThan(court);
  expect(moyen).toBeLessThan(long);
});

test('on passe par le hall au départ et à chaque changement de salle', () => {
  expect(PETIT.map((_, i) => entreDansSalle(PETIT, i))).toEqual([true, false, true]);
});

test('démarrer : par le hall, ou directement devant le souvenir en mouvement réduit', () => {
  expect(demarrer(PETIT)).toEqual({ statut: 'en_cours', rang: 0, phase: 'hall', ecoule: 0 });
  expect(demarrer(PETIT, true).phase).toBe('approche');
  expect(demarrer([]).statut).toBe('finie');
});

test('le trajet va de 2006 à 2046 et s’arrête', () => {
  let etat = demarrer(ETAPES);
  const vus: string[] = [];
  let pas = 0;
  while (etat.statut === 'en_cours' && pas < 10_000) {
    const v = vue(etat, ETAPES);
    if (v?.souvenir && vus.at(-1) !== v.souvenir) vus.push(v.souvenir);
    etat = avancer(etat, ETAPES, 500);
    pas++;
  }
  expect(etat.statut).toBe('finie');
  expect(vus).toEqual(ETAPES.map((e) => e.id));
  expect(pas * 500).toBeGreaterThanOrEqual(dureeTotale(ETAPES));
  // Une fois finie, la visite ne bouge plus.
  expect(avancer(etat, ETAPES, 60_000)).toBe(etat);
});

test('avancer enchaîne les phases : hall, approche, approche suivante, hall de la salle suivante', () => {
  const lecture = dureeLecture(PETIT[0] as Etape);
  let etat = avancer(demarrer(PETIT), PETIT, DUREE_HALL + 10);
  expect(etat).toMatchObject({ rang: 0, phase: 'approche', ecoule: 10 });
  etat = avancer(etat, PETIT, lecture);
  expect(etat).toMatchObject({ rang: 1, phase: 'approche', ecoule: 10 });
  etat = avancer(etat, PETIT, lecture);
  expect(etat).toMatchObject({ rang: 2, phase: 'hall' });
  etat = avancer(etat, PETIT, DUREE_HALL + lecture + DUREE_RETOUR);
  expect(etat.statut).toBe('finie');
});

test('la vue : la salle en entier au hall et au retour, le souvenir à l’approche', () => {
  expect(vue(ARRETEE, PETIT)).toBeNull();
  const depart = demarrer(PETIT);
  expect(vue(depart, PETIT)).toEqual({ salle: 'a', souvenir: null });
  expect(vue({ ...depart, phase: 'approche' }, PETIT)).toEqual({ salle: 'a', souvenir: 'a1' });
  expect(vue({ ...depart, rang: 2 }, PETIT)).toEqual({ salle: 'b', souvenir: null });
  expect(vue({ ...depart, rang: 2, phase: 'retour' }, PETIT)).toEqual({
    salle: 'b',
    souvenir: null,
  });
});

test('la pause arrête le temps ; la reprise repart d’où l’on était', () => {
  const enCours = avancer(demarrer(PETIT), PETIT, 1000);
  const enPause = pause(enCours);
  expect(enPause.statut).toBe('en_pause');
  expect(avancer(enPause, PETIT, 60_000)).toBe(enPause);
  expect(restant(enPause, PETIT)).toBe(DUREE_HALL - 1000);
  expect(reprendre(enPause)).toEqual(enCours);
  // Sans effet hors de leur état.
  expect(pause(ARRETEE)).toBe(ARRETEE);
  expect(reprendre(enCours)).toBe(enCours);
});

test('suivant : un souvenir de plus, même en pause, et la fin après le dernier', () => {
  let etat = demarrer(PETIT);
  // Au hall, « Suivant » arrive tout de suite devant le souvenir vers lequel on allait.
  etat = suivant(etat, PETIT);
  expect(etat).toMatchObject({ rang: 0, phase: 'approche', statut: 'en_cours' });
  etat = suivant(pause(etat), PETIT);
  expect(etat).toMatchObject({ rang: 1, phase: 'approche', statut: 'en_pause' });
  // Changement de salle : par le hall, sauf en mouvement réduit.
  expect(suivant(etat, PETIT)).toMatchObject({ rang: 2, phase: 'hall' });
  etat = suivant(etat, PETIT, true);
  expect(etat).toMatchObject({ rang: 2, phase: 'approche' });
  etat = suivant(etat, PETIT);
  expect(etat.statut).toBe('finie');
  expect(vue(etat, PETIT)).toEqual({ salle: 'b', souvenir: null });
  expect(suivant(etat, PETIT)).toBe(etat);
});

test('en mouvement réduit, chaque appui sur Suivant montre un souvenir, sans détour', () => {
  let etat = demarrer(ETAPES, true);
  const vus: (string | null | undefined)[] = [];
  while (etat.statut !== 'finie') {
    vus.push(vue(etat, ETAPES)?.souvenir);
    etat = suivant(etat, ETAPES, true);
  }
  expect(vus).toEqual(ETAPES.map((e) => e.id));
});

test('quitter arrête tout', () => {
  expect(quitter()).toEqual(ARRETEE);
  expect(suivant(quitter(), PETIT)).toEqual(ARRETEE);
  expect(DUREE_RETOUR).toBeGreaterThan(0);
});
