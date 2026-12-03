import type { Salle } from '../types.ts';

export const SALLES: readonly Salle[] = [
  {
    id: 'soigner',
    nom: 'Soigner',
    presentation: 'Des gestes et des découvertes qui ont changé la façon de prendre soin de nous.',
  },
  {
    id: 'reparer',
    nom: 'Réparer la planète',
    presentation: 'Des réussites qui ont aidé le vivant à reprendre sa place.',
  },
  {
    id: 'explorer',
    nom: 'Explorer',
    presentation: 'Des découvertes qui ont repoussé les limites de ce que nous pouvons observer.',
  },
  {
    id: 'relier',
    nom: 'Relier',
    presentation:
      'Des idées qui ont rapproché des gens et rendu les savoirs plus faciles à partager.',
  },
  {
    id: 'habiter',
    nom: 'Habiter et nourrir',
    presentation: 'Des façons de mieux se loger, se déplacer et se nourrir.',
  },
  {
    id: 'cabinet',
    nom: 'Le cabinet des curiosités',
    presentation: 'Des inventions inattendues et des hasards qui ont bien tourné.',
  },
];
