import { expect, test } from 'vitest';
import { creerMusee, journalEnMemoire, SALLES, SOUVENIRS } from '../../core/index.ts';
import {
  chercherSouvenirs,
  lireSouvenir,
  listerSalles,
  MAX_RESULTATS,
  normaliser,
  souvenirsMenaces,
} from './outils.ts';

const HEURE = 60 * 60 * 1000;

function musee(maintenant = 10) {
  return creerMusee(journalEnMemoire(), { ouvertLe: 0, horloge: () => maintenant });
}

test('normaliser ignore la casse, les accents et les apostrophes typographiques', () => {
  expect(normaliser('Élan’ À LA Lune')).toBe("elan' a la lune");
});

test('lister_salles donne les six salles et compte chaque souvenir une fois', () => {
  const salles = listerSalles(musee());
  expect(salles.map((salle) => salle.id)).toEqual(SALLES.map((salle) => salle.id));
  const total = salles.reduce((somme, salle) => somme + salle.souvenirs.total, 0);
  expect(total).toBe(SOUVENIRS.length);
  for (const salle of salles) {
    const { total, nets, voiles, presqueEffaces } = salle.souvenirs;
    expect(nets + voiles + presqueEffaces).toBe(total);
  }
});

test("lister_salles suit l'effacement : tout est presque effacé après cinq jours", () => {
  const salles = listerSalles(musee(5 * 24 * HEURE));
  expect(salles.every((salle) => salle.souvenirs.presqueEffaces === salle.souvenirs.total)).toBe(
    true,
  );
});

test('chercher_souvenirs ignore la casse et les accents', () => {
  const avec = chercherSouvenirs(musee(), { texte: 'ESPACE' }).map((s) => s.id);
  expect(avec).toContain('expresso-espace-2015');
  const accents = chercherSouvenirs(musee(), { texte: 'egypte' }).map((s) => s.id);
  expect(accents.length).toBeGreaterThan(0);
  expect(chercherSouvenirs(musee(), { texte: 'Égypte' }).map((s) => s.id)).toEqual(accents);
});

test('chercher_souvenirs exige tous les mots et filtre par salle et par état', () => {
  const m = musee();
  expect(chercherSouvenirs(m, { texte: 'expresso Cristoforetti' }).map((s) => s.id)).toEqual([
    'expresso-espace-2015',
  ]);
  expect(chercherSouvenirs(m, { texte: 'expresso zzzz' })).toEqual([]);
  expect(chercherSouvenirs(m, { texte: 'espace', salle: 'soigner' })).toEqual([]);
  expect(chercherSouvenirs(m, { texte: 'espace', etat: 'voile' })).toEqual([]);
  expect(chercherSouvenirs(m, { texte: 'espace', etat: 'net' }).length).toBeGreaterThan(0);
});

test('chercher_souvenirs renvoie dix souvenirs au plus, sans compter de visite', () => {
  const m = musee();
  const trouves = chercherSouvenirs(m, { texte: 'je me souviens' });
  expect(trouves).toHaveLength(MAX_RESULTATS);
  expect(Object.keys(trouves[0] ?? {}).sort()).toEqual(['annee', 'etat', 'id', 'salle', 'titre']);
  expect(m.visites()).toEqual([]);
});

test('lire_souvenir donne la fiche, avec la source ou « rapporté »', () => {
  const m = musee();
  const archive = lireSouvenir(m, 'expresso-espace-2015');
  expect(archive).toMatchObject({
    id: 'expresso-espace-2015',
    annee: 2015,
    etat: 'net',
    ravivages: 0,
    source: { reference: expect.any(String), lien: expect.stringMatching(/^https:/) },
  });
  expect(archive?.cartel.startsWith('Je me souviens')).toBe(true);
  expect(archive?.evoque.length).toBeGreaterThan(0);
  const futur = SOUVENIRS.find((souvenir) => !souvenir.source);
  expect(lireSouvenir(m, futur?.id ?? '')?.source).toBe('rapporté');
  expect(lireSouvenir(m, 'inexistant')).toBeUndefined();
  expect(m.visites()).toEqual([]);
});

test('souvenirs_menaces suit le classement du musée', () => {
  const m = musee(30 * HEURE);
  const menaces = souvenirsMenaces(m, 3);
  expect(menaces.map((s) => s.id)).toEqual(m.plusMenaces(3).map((s) => s.id));
  expect(menaces).toHaveLength(3);
  expect(m.visites()).toEqual([]);
});

test('chercher_souvenirs ne trouve rien pour un texte sans aucun mot', () => {
  expect(chercherSouvenirs(musee(), { texte: '   ' })).toEqual([]);
  expect(chercherSouvenirs(musee(), { texte: '\t \u00a0\n' })).toEqual([]);
});
