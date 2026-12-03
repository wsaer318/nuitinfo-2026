import { expect, test } from 'vitest';
import { SOUVENIRS } from './catalogue/souvenirs.ts';
import { creerMusee, journalEnMemoire } from './musee.ts';

const archive = 'onde-gravitationnelle-2015';
const rapporte = 'premiere-vague-lisa-2037';
const demande = { session: 'onglet-a', provenance: 'terminal' } as const;

test('le musée reconstitue sa mémoire, le registre et les promesses au redémarrage', () => {
  const journal = journalEnMemoire();
  const musee = creerMusee(journal, { ouvertLe: 0, horloge: () => 10_000 });
  expect(musee.memoire()).toEqual({
    ouvertLe: 0,
    maintenant: 10_000,
    souvenirs: Object.fromEntries(
      SOUVENIRS.map(({ id }) => [id, { dernierRavivage: null, ravivages: 0 }]),
    ),
  });
  expect(musee.raviver(archive, demande)).toMatchObject({
    resultat: 'accepte',
    visite: 'v1',
    etat: { dernierRavivage: 10_000, nettete: 1, ravivages: 1 },
  });
  expect(musee.promettre(archive)).toBe(true);
  expect(musee.promettre('inconnu')).toBe(false);
  expect(musee.raviver(rapporte, demande)).toMatchObject({ resultat: 'accepte', visite: 'v2' });
  expect(journal.lire()).toEqual([
    { genre: 'ouverture', quand: 0 },
    { genre: 'visite', id: 'v1', souvenir: archive, quand: 10_000, provenance: 'terminal' },
    { genre: 'promesse', souvenir: archive, quand: 10_000 },
    { genre: 'visite', id: 'v2', souvenir: rapporte, quand: 10_000, provenance: 'terminal' },
  ]);
  const relu = creerMusee(journal, { ouvertLe: 99, horloge: () => 10_001 });
  expect(relu.memoire().ouvertLe).toBe(0);
  expect(relu.souvenir(archive)?.id).toBe(archive);
  expect(relu.souvenir('inconnu')).toBeUndefined();
  expect(relu.etat('inconnu')).toBeUndefined();
  expect(relu.etat(archive)).toMatchObject({ dernierRavivage: 10_000, ravivages: 1 });
  expect(relu.visites(rapporte)).toEqual([
    { id: 'v2', souvenir: rapporte, quand: 10_000, provenance: 'terminal' },
  ]);
  expect(relu.promesses()).toEqual({ [archive]: 1 });
  expect(relu.plusMenaces(1).map(({ id }) => id)).toEqual(['visite-du-musee-2046']);
  expect(relu.raviver(archive, demande)).toMatchObject({ resultat: 'accepte', visite: 'v3' });
});

test('une répétition ne change ni l’heure du dernier ravivage ni le compteur', () => {
  let maintenant = 100;
  const journal = journalEnMemoire();
  const musee = creerMusee(journal, { horloge: () => maintenant });
  expect(journal.lire()).toEqual([{ genre: 'ouverture', quand: 100 }]);
  expect(musee.raviver('inconnu', demande)).toEqual({ resultat: 'inconnu' });
  expect(musee.raviver(archive, demande).resultat).toBe('accepte');
  maintenant = 600_099;
  expect(musee.raviver(archive, demande)).toMatchObject({
    resultat: 'repete',
    etat: { dernierRavivage: 100, ravivages: 1 },
  });
  expect(musee.raviver(archive, { ...demande, session: 'onglet-b' }).visite).toBe('v2');
  maintenant = 600_100;
  expect(musee.raviver(archive, demande).visite).toBe('v3');
  expect(musee.visites(archive)).toHaveLength(3);
});

test('un ajout échoué laisse le ravivage disponible à la prochaine tentative', () => {
  const journal = journalEnMemoire();
  let echec = true;
  const musee = creerMusee({
    lire: journal.lire,
    ajouter(ecriture) {
      if (echec && ecriture.genre === 'visite') throw new Error('disque plein');
      journal.ajouter(ecriture);
    },
  });
  expect(() => musee.raviver(archive, demande)).toThrow('disque plein');
  expect(musee.visites()).toEqual([]);
  expect(musee.etat(archive)).toMatchObject({ dernierRavivage: null, ravivages: 0 });
  echec = false;
  expect(musee.raviver(archive, demande).visite).toBe('v1');
});
