import type { Point, Souvenir } from '../types.ts';
import { contour, onde } from './traits.ts';

const milieuDuCote: Point = [-0.46, 0.04, -0.22];

export const SOUVENIRS: readonly Souvenir[] = [
  {
    id: 'onde-gravitationnelle-2015',
    salle: 'explorer',
    annee: 2015,
    titre: "Le jour où l'on a entendu l'espace-temps",
    lieu: 'Livingston et Hanford, États-Unis',
    qui: 'Collaborations LIGO et Virgo',
    cartel:
      "Je me souviens du 14 septembre 2015 : deux faisceaux laser ont frémi, à sept millièmes de seconde d'écart, en Louisiane puis dans l'État de Washington. C'était l'écho de deux trous noirs qui fusionnaient, à plus d'un milliard d'années-lumière. Depuis ce jour, on n'observe plus seulement le ciel, on l'écoute.",
    source: {
      reference:
        'LIGO Scientific Collaboration, « Observation of gravitational waves from a binary black hole merger »',
      lien: 'https://ligo.org/science-summaries/gw150914/',
      consulteLe: '2026-12-03',
    },
    trait: onde(),
    evoque:
      "Une onde qui se resserre et s'amplifie, puis s'éteint : le signal mesuré, dont la fréquence monte de 35 à 150 hertz en deux dixièmes de seconde.",
  },
  {
    id: 'premiere-vague-lisa-2037',
    salle: 'explorer',
    annee: 2037,
    titre: "La première vague entendue depuis l'espace",
    lieu: 'En orbite autour du Soleil, derrière la Terre',
    qui: 'Mission LISA',
    cartel:
      "Je me souviens de la première vague entendue depuis l'espace. Trois satellites formaient un triangle de deux millions et demi de kilomètres de côté, et ils ont frémi ensemble. Ce soir-là, des écoles du monde entier ont écouté le même son.",
    ancre: {
      reference:
        'Agence spatiale européenne, adoption de la mission LISA le 25 janvier 2024, lancement prévu en 2035',
      lien: 'https://www.esa.int/articles/about-us/directorates/science/lisa/capturing-the-ripples-of-spacetime-lisa-gets-go-ahead',
      consulteLe: '2026-12-03',
    },
    trait: contour([
      milieuDuCote,
      [-0.82, -0.57, -0.6],
      [0.85, -0.49, 0.2],
      [-0.1, 0.65, 0.16],
      milieuDuCote,
      [-0.29, -0.1, -0.06],
      [-0.12, 0.16, 0.03],
      [0.05, -0.1, 0.12],
      [0.22, 0.16, 0.21],
      [0.39, -0.1, 0.28],
      [0.56, 0.15, 0.37],
      [0.76, 0.01, 0.46],
    ]),
    evoque:
      "Un grand triangle incliné, tracé d'un seul geste, qu'une ondulation traverse : trois satellites et la vague qu'ils attendent.",
  },
];
