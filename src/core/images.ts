import { natureDe } from './nettete.ts';
import type { Souvenir } from './types.ts';

/** Domaine public, CC0, CC BY et CC BY-SA, avec ou sans version et portage. Jamais NC ni ND. */
const LICENCE_LIBRE = /^(?:Domaine public|CC0(?: 1\.0)?|CC BY(?:-SA)?(?: \d\.\d)?(?: [a-z]{2})?)$/;

/** La licence permet-elle de servir l'image sur le site ? */
export function licenceLibre(licence: string): boolean {
  return LICENCE_LIBRE.test(licence.trim());
}

/**
 * Ce qui ne va pas dans l'image d'un souvenir ; une liste vide si tout est en ordre.
 * Une image d'archive accompagne un souvenir réel et sourcé ; une image imaginée, un souvenir
 * du futur. Le texte alternatif et le crédit sont obligatoires dans les deux cas.
 */
export function problemesImage(souvenir: Souvenir): string[] {
  const image = souvenir.image;
  if (!image) return [];
  const problemes: string[] = [];
  if (image.nature === 'archive' && !(natureDe(souvenir) === 'archive' && souvenir.source)) {
    problemes.push('une image d’archive accompagne seulement un souvenir réel et sourcé');
  }
  if (image.nature === 'imaginee' && natureDe(souvenir) !== 'rapporte') {
    problemes.push('une image imaginée accompagne seulement un souvenir du futur');
  }
  if (!image.alt.trim()) problemes.push('texte alternatif manquant');
  if (!image.credit.auteur.trim()) problemes.push('auteur manquant');
  if (!licenceLibre(image.credit.licence)) {
    problemes.push(`licence refusée : « ${image.credit.licence} »`);
  }
  if (image.nature === 'archive' && !/^https:\/\//.test(image.credit.lien ?? '')) {
    problemes.push('lien vers la source manquant');
  }
  if (!new RegExp(`^/souvenirs/${souvenir.id}\\.(?:webp|jpg|png)$`).test(image.chemin)) {
    problemes.push(`chemin inattendu : ${image.chemin}`);
  }
  if (!(image.largeur > 0 && image.largeur <= 900 && image.hauteur > 0)) {
    problemes.push('dimensions manquantes ou largeur au-delà de 900 px');
  }
  return problemes;
}
