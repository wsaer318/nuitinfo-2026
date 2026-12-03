import type { ImageSouvenir } from '../types.ts';

/**
 * Les images des souvenirs, servies depuis `public/souvenirs/` et inscrites dans
 * `public/SOURCES.md`. Un souvenir réel sans image libre et pertinente reste sans image.
 */

function archive(
  id: string,
  alt: string,
  auteur: string,
  licence: string,
  lien: string,
  [largeur, hauteur]: readonly [number, number],
): ImageSouvenir {
  return {
    chemin: `/souvenirs/${id}.webp`,
    alt,
    nature: 'archive',
    credit: { auteur, licence, lien },
    largeur,
    hauteur,
  };
}

function imaginee(id: string, alt: string): ImageSouvenir {
  return {
    chemin: `/souvenirs/${id}.webp`,
    alt,
    nature: 'imaginee',
    credit: { auteur: 'Rémanence, image générée avec Codex', licence: 'CC0' },
    largeur: 900,
    hauteur: 600,
  };
}

const COMMONS = 'https://commons.wikimedia.org/wiki/File:';

export const IMAGES: Readonly<Record<string, ImageSouvenir>> = {
  'william-kamkwamba-2006': archive(
    'william-kamkwamba-2006',
    'Une éolienne de bois et de métal, montée sur un pylône de perches, devant des cases au toit de chaume.',
    'Erik Hersman (photo de Tom Rielly)',
    'CC BY 2.0',
    `${COMMONS}William_Kamkwambas_old_windmill.jpg`,
    [800, 600],
  ),
  'kiwix-2007': archive(
    'kiwix-2007',
    'Un jeune homme installe Kiwix sur un ordinateur portable dans une salle du lycée de Tivaouane, au Sénégal.',
    'GastelEtzwane',
    'CC BY-SA 4.0',
    `${COMMONS}Installation_Kiwix_au_Lyc%C3%A9e_de_Tivaouane.jpg`,
    [506, 900],
  ),
  'ushahidi-2008': archive(
    'ushahidi-2008',
    'Une dizaine de personnes autour d’une table à Nairobi regardent ensemble une nouvelle version d’Ushahidi sur des ordinateurs portables.',
    'Erik Hersman',
    'CC BY 2.0',
    `${COMMONS}Checking_out_the_latest_Ushahidi_build.jpg`,
    [900, 599],
  ),
  'wcag-2-0-2008': archive(
    'wcag-2-0-2008',
    'Une plage braille posée devant un clavier : une rangée de petits picots qui se lèvent pour former le texte de l’écran.',
    'Eddau',
    'CC0',
    `${COMMONS}Refreshable_Braille_display_2010_0123.JPG`,
    [900, 675],
  ),
  'reprap-2008': archive(
    'reprap-2008',
    'Une pièce en plastique vert et bleu, imprimée par une imprimante RepRap Darwin pour en monter une autre, sur une table en bois.',
    'Zach Hoeken',
    'CC BY-SA 2.0',
    `${COMMONS}RepRap_Darwin_part_selfprinted.jpg`,
    [900, 675],
  ),
  'cartographes-haiti-2010': archive(
    'cartographes-haiti-2010',
    'La carte OpenStreetMap de Port-au-Prince quatre jours après le séisme de janvier 2010 : routes et rues tracées par les bénévoles.',
    'Mikel Maron, données des contributeurs OpenStreetMap',
    'CC BY 2.0',
    `${COMMONS}OpenStreetMap_Haiti_20090114.png`,
    [900, 726],
  ),
  'liter-of-light-2011': archive(
    'liter-of-light-2011',
    'Des dizaines de bouteilles d’eau éclairées dans l’obscurité, installation du Musée de demain à Rio sur la lampe de Moser.',
    'Edvaldo LL Souza',
    'CC BY-SA 4.0',
    `${COMMONS}Exposicao_Lampada_de_Moser.jpg`,
    [900, 506],
  ),
  'saut-stratospherique-2012': archive(
    'saut-stratospherique-2012',
    'La capsule pressurisée d’où Felix Baumgartner a sauté, exposée au musée Steven F. Udvar-Hazy, porte ouverte.',
    'Balon Greyjoy',
    'CC0',
    `${COMMONS}20180328_Stratos_capsule_Udvar-Hazy.jpg`,
    [600, 900],
  ),
  'g0v-2012': archive(
    'g0v-2012',
    'Lors d’un hackathon g0v à Taipei en 2015, deux personnes présentent un graphe de données projeté sur un grand écran.',
    '零時政府 (g0v)',
    'CC BY 2.0',
    `${COMMONS}G0v_hackathon_13_(17210921215).jpg`,
    [900, 600],
  ),
  'raspberry-pi-2012': archive(
    'raspberry-pi-2012',
    'Une carte Raspberry Pi modèle B, verte, avec ses prises USB, réseau, vidéo et audio, sur fond blanc.',
    'Tors',
    'CC BY-SA 3.0 de',
    `${COMMONS}Raspberry_Pi_Model_B_Rev._2.jpg`,
    [900, 600],
  ),
  'bras-imprime-nuba-2013': archive(
    'bras-imprime-nuba-2013',
    'Une main prothétique blanche imprimée en 3D, articulée par des vis, du même type que celles imprimées dans les monts Nuba.',
    'Food and Drug Administration des États-Unis',
    'Domaine public',
    `${COMMONS}3-D_Printed_Prosthetic_Hand_(5229)_(18306292659).jpg`,
    [900, 636],
  ),
  'homo-naledi-2013': archive(
    'homo-naledi-2013',
    'Le crâne et la mâchoire reconstitués d’Homo naledi, fragments d’os gris sur fond noir.',
    'Lee Berger et al., eLife (2015)',
    'CC BY 4.0',
    `${COMMONS}Homo_naledi_assembled_skull.jpg`,
    [900, 806],
  ),
  'ecole-flottante-makoko-2013': archive(
    'ecole-flottante-makoko-2013',
    'Des élèves de l’école Whayinna de Makoko, en chemise blanche, dansent pour la fête de fin d’année.',
    'CEE-HOPE Nigeria',
    'CC BY-SA 4.0',
    `${COMMONS}CEE-HOPE_NIGERIA_FOR_WIKI_LOVES_WOMEN%27S_PROJECT_IN_NIGERIA_3.jpg`,
    [900, 675],
  ),
  'onde-gravitationnelle-2015': archive(
    'onde-gravitationnelle-2015',
    'Le bras nord de l’interféromètre LIGO à Hanford : un long tunnel en béton file tout droit à travers la steppe.',
    'Umptanum',
    'CC BY-SA 3.0',
    `${COMMONS}Northern_leg_of_LIGO_interferometer_on_Hanford_Reservation.JPG`,
    [900, 675],
  ),
  'expresso-espace-2015': archive(
    'expresso-espace-2015',
    'Samantha Cristoforetti boit dans une poche son premier expresso, à bord de la Station spatiale, à côté de la machine ISSpresso.',
    'NASA',
    'Domaine public',
    `${COMMONS}ESA_astronaut_Samantha_Cristoforetti_enjoys_the_first_espresso_on_the_ISS_(ISS043-E-160082).jpg`,
    [900, 599],
  ),
  'gorille-de-montagne-2018': archive(
    'gorille-de-montagne-2018',
    'Un gorille de montagne à demi caché dans la végétation du parc national des Virunga.',
    'Ad Meskens',
    'CC BY-SA 3.0',
    `${COMMONS}Mountain_gorilla_Virunga_21.jpg`,
    [900, 618],
  ),
  'yacouba-sawadogo-2018': archive(
    'yacouba-sawadogo-2018',
    'Portrait de Yacouba Sawadogo, en boubou rayé bleu et blanc et bonnet brodé, devant des arbres.',
    'EKokou',
    'CC BY-SA 4.0',
    `${COMMONS}Yacouba_Sawadogo.jpg`,
    [622, 900],
  ),
  'comete-borissov-2019': archive(
    'comete-borissov-2019',
    'La comète interstellaire 2I/Borissov vue par le télescope Hubble : un noyau bleu entouré d’une chevelure diffuse, sur le noir.',
    'NASA, ESA et D. Jewitt (UCLA)',
    'Domaine public',
    `${COMMONS}Comet_2I-Borisov_(2019-53-4578).tif`,
    [900, 900],
  ),
  'sanctuaire-palau-2020': archive(
    'sanctuaire-palau-2020',
    'Un poisson-clown orange dans une anémone, sur le récif de Big Drop Off, à Palau.',
    'Matt Kieffer',
    'CC BY-SA 2.0',
    `${COMMONS}Anemonefish_on_Big_Drop_Off_reef,_Palau_(9971921233).jpg`,
    [900, 675],
  ),
  'vaccin-r21-nanoro-2023': archive(
    'vaccin-r21-nanoro-2023',
    'Un moustique Anopheles gambiae, vecteur du paludisme, posé sur une peau, sur fond bleu.',
    'CDC, James Gathany',
    'Domaine public',
    `${COMMONS}Anopheles_gambiae_mosquito_feeding_(CDC_PHIL_1354).jpg`,
    [900, 599],
  ),
  'traite-haute-mer-2023': archive(
    'traite-haute-mer-2023',
    'Carte du monde des aires marines protégées en novembre 2022 : des taches vertes et bleues, presque toutes près des côtes.',
    'Yo.russmo',
    'CC BY-SA 4.0',
    `${COMMONS}Global_Marine_Protected_Areas_as_of_Nov_2022.png`,
    [900, 633],
  ),
  'neoliner-origin-2025': archive(
    'neoliner-origin-2025',
    'Le cargo à voile Neoliner Origin sur la Loire, à côté du pont de Saint-Nazaire.',
    'Lantus',
    'CC BY-SA 3.0',
    `${COMMONS}Neoliner_Origin_with_the_Pont_de_Saint-Nazaire_(cropped).jpg`,
    [900, 601],
  ),
  'apophis-2031': imaginee(
    'apophis-2031',
    'Illustration en traits de lumière : deux enfants de dos, en classe, regardent sur un écran un astéroïde frôler la Terre et repartir.',
  ),
  'dernier-ver-de-guinee-2032': imaginee(
    'dernier-ver-de-guinee-2032',
    'Illustration en traits de lumière : une main posée sur un registre refermé, dans un dispensaire, à côté d’un fil enroulé sur un bâton.',
  ),
  'identite-pour-tous-2033': imaginee(
    'identite-pour-tous-2033',
    'Illustration en traits de lumière : au guichet d’une école, une main tend une carte d’identité ; une petite fille attend de dos.',
  ),
  'aires-protegees-kunming-montreal-2034': imaginee(
    'aires-protegees-kunming-montreal-2034',
    'Illustration en traits de lumière : deux forêts reliées par une rivière, un cerf et des oiseaux, dessinées sur une grande feuille.',
  ),
  'dragonfly-sur-titan-2035': imaginee(
    'dragonfly-sur-titan-2035',
    'Illustration : un drone à rotors vole au-dessus des dunes orangées de Titan, son ombre portée sur le sol.',
  ),
  'eau-au-robinet-2036': imaginee(
    'eau-au-robinet-2036',
    'Illustration en traits de lumière : un robinet de village remplit un verre ; un bidon jaune attend près d’une porte ouverte.',
  ),
  'premiere-vague-lisa-2037': imaginee(
    'premiere-vague-lisa-2037',
    'Illustration en traits de lumière : trois satellites tiennent un triangle, traversé par des ondes concentriques.',
  ),
  'grande-muraille-verte-2038': imaginee(
    'grande-muraille-verte-2038',
    'Illustration en traits de lumière : une rangée de jeunes arbres à travers le sable, une calebasse posée à l’ombre de l’un d’eux.',
  ),
  'premiere-fusion-iter-2041': imaginee(
    'premiere-fusion-iter-2041',
    'Illustration en traits de lumière : une technicienne de dos, cahier en main, devant l’anneau d’un tokamak où brille une étincelle.',
  ),
  'generation-sans-cancer-du-col-2044': imaginee(
    'generation-sans-cancer-du-col-2044',
    'Illustration en traits de lumière : un ruban de sensibilisation posé sur une étagère de dispensaire, près d’une pile de carnets.',
  ),
  'visite-du-musee-2046': imaginee(
    'visite-du-musee-2046',
    'Illustration en traits de lumière : un musée à fronton et colonnes, porte ouverte ; des visiteurs montent les marches.',
  ),
};
