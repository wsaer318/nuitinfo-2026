import { readdirSync, readFileSync, statSync } from 'node:fs';
import { expect, test } from 'vitest';
import { SOUVENIRS } from './catalogue/souvenirs.ts';
import { licenceLibre, problemesImage } from './images.ts';
import { natureDe } from './nettete.ts';
import type { ImageSouvenir, Souvenir } from './types.ts';

const reel = SOUVENIRS.find((s) => s.id === 'raspberry-pi-2012') as Souvenir;
const futur = SOUVENIRS.find((s) => s.id === 'apophis-2031') as Souvenir;

function image(id: string, nature: ImageSouvenir['nature']): ImageSouvenir {
  return {
    chemin: `/souvenirs/${id}.webp`,
    alt: 'Ce que montre l’image.',
    nature,
    credit: { auteur: 'Quelqu’un', licence: 'CC BY-SA 4.0', lien: 'https://exemple.org/image' },
    largeur: 900,
    hauteur: 600,
  };
}

test.each([
  ['Domaine public', true],
  ['CC0', true],
  ['CC BY 2.0', true],
  ['CC BY-SA 3.0 de', true],
  ['CC BY-NC 4.0', false],
  ['CC BY-ND 2.0', false],
  ['CC BY-NC-SA 4.0', false],
  ['Tous droits réservés', false],
  ['', false],
])('la licence « %s » est acceptée : %s', (licence, attendu) => {
  expect(licenceLibre(licence)).toBe(attendu);
});

test('un souvenir sans image ne pose aucun problème', () => {
  expect(problemesImage({ ...reel, image: undefined })).toEqual([]);
});

test('une image d’archive va à un souvenir réel et sourcé, jamais à un souvenir du futur', () => {
  expect(problemesImage({ ...reel, image: image(reel.id, 'archive') })).toEqual([]);
  expect(problemesImage({ ...reel, source: undefined, image: image(reel.id, 'archive') })).toEqual([
    'une image d’archive accompagne seulement un souvenir réel et sourcé',
  ]);
  expect(problemesImage({ ...futur, image: image(futur.id, 'archive') })).toContain(
    'une image d’archive accompagne seulement un souvenir réel et sourcé',
  );
});

test('une image imaginée va à un souvenir du futur, jamais à un souvenir réel', () => {
  expect(problemesImage({ ...futur, image: image(futur.id, 'imaginee') })).toEqual([]);
  expect(problemesImage({ ...reel, image: image(reel.id, 'imaginee') })).toEqual([
    'une image imaginée accompagne seulement un souvenir du futur',
  ]);
});

test('le texte alternatif, l’auteur, une licence libre et le lien d’archive sont obligatoires', () => {
  const sans = image(reel.id, 'archive');
  const problemes = problemesImage({
    ...reel,
    image: { ...sans, alt: ' ', credit: { auteur: '', licence: 'CC BY-NC 4.0' } },
  });
  expect(problemes).toEqual([
    'texte alternatif manquant',
    'auteur manquant',
    'licence refusée : « CC BY-NC 4.0 »',
    'lien vers la source manquant',
  ]);
});

test('le chemin désigne le souvenir et l’image ne dépasse pas 900 px de large', () => {
  const autre = { ...image(reel.id, 'archive'), chemin: 'https://ailleurs.org/x.webp' };
  expect(problemesImage({ ...reel, image: autre })).toEqual([
    'chemin inattendu : https://ailleurs.org/x.webp',
  ]);
  const large = { ...image(reel.id, 'archive'), largeur: 1600 };
  expect(problemesImage({ ...reel, image: large })).toEqual([
    'dimensions manquantes ou largeur au-delà de 900 px',
  ]);
});

/** Souvenirs réels sans image libre et pertinente : tous les autres en ont une. */
const SANS_IMAGE = [
  'logement-d-abord-2007',
  'cuba-vih-2015',
  'hepatite-c-egypte-2018',
  'eleclink-2022',
  'dreeft-concours-lepine-2023',
];

test('chaque souvenir a son image, sauf les cinq souvenirs réels listés', () => {
  const sans = SOUVENIRS.filter((s) => !s.image).map((s) => s.id);
  expect(sans).toEqual(SANS_IMAGE);
  for (const id of SANS_IMAGE) {
    const souvenir = SOUVENIRS.find((s) => s.id === id);
    expect(souvenir && natureDe(souvenir), id).toBe('archive');
  }
});

test('chaque image du catalogue est valide, servie par le site, légère et inscrite dans SOURCES.md', () => {
  const sources = readFileSync('public/SOURCES.md', 'utf8');
  const avecImage = SOUVENIRS.filter((s) => s.image);
  expect(avecImage.length).toBe(SOUVENIRS.length - SANS_IMAGE.length);
  for (const souvenir of avecImage) {
    const image = souvenir.image as ImageSouvenir;
    expect(problemesImage(souvenir), souvenir.id).toEqual([]);
    expect(image.nature, souvenir.id).toBe(
      natureDe(souvenir) === 'archive' ? 'archive' : 'imaginee',
    );
    const fichier = `public${image.chemin}`;
    expect(statSync(fichier).size, fichier).toBeLessThanOrEqual(100 * 1024);
  }

  // Fichiers servis, catalogue et registre : les trois listes sont identiques.
  const catalogue = avecImage.map((s) => s.image?.chemin.slice(1)).sort();
  const fichiers = readdirSync('public/souvenirs')
    .map((nom) => `souvenirs/${nom}`)
    .sort();
  const registre = [...sources.matchAll(/^\| `(souvenirs\/[^`]+)`/gm)].map((m) => m[1]).sort();
  expect(fichiers).toEqual(catalogue);
  expect(registre).toEqual(catalogue);
});
