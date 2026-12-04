import type { Source, Souvenir } from '../types.ts';
import { IMAGES } from './images.ts';
import { plume, signal } from './traits.ts';

function releve(reference: string, lien: string): Source {
  return { reference, lien, consulteLe: '2026-12-03' };
}

const CATALOGUE: readonly Souvenir[] = [
  {
    id: 'william-kamkwamba-2006',
    salle: 'cabinet',
    annee: 2006,
    titre: 'L’éolienne de William Kamkwamba',
    lieu: 'Wimbe, près de Kasungu, Malawi',
    qui: 'William Kamkwamba',
    cartel:
      'Je me souviens de l’éolienne de William Kamkwamba dont un journal de Blantyre a parlé en novembre 2006. Il l’avait montée avec de l’eucalyptus, des pièces de vélo et de la ferraille. Son père pouvait faire fonctionner sa radio avec le courant qu’elle produisait.',
    source: releve(
      'Wikipédia, « William Kamkwamba »',
      'https://en.wikipedia.org/wiki/William_Kamkwamba',
    ),
    trait: plume(
      'M -0.34 -0.92 L 0 0.18 C -0.13 0.439 -0.097 0.772 0 0.92 C 0.098 0.772 0.13 0.439 0 0.18 ' +
        'C -0.159 -0.062 -0.464 -0.2 -0.641 -0.19 C -0.561 -0.032 -0.289 0.163 0 0.18 ' +
        'C 0.289 0.163 0.561 -0.032 0.641 -0.19 C 0.464 -0.2 0.159 -0.062 0 0.18 ' +
        'L 0.34 -0.92 L -0.34 -0.92',
    ),
    evoque:
      'Trois pales tournent au sommet d’un pylône, l’éolienne que William Kamkwamba a montée avec des pièces de récupération.',
  },
  {
    id: 'kiwix-2007',
    salle: 'relier',
    annee: 2007,
    titre: 'Wikipédia hors connexion',
    lieu: 'Hors connexion',
    qui: 'Emmanuel Engelhart et Renaud Gaudin, projet libre Kiwix',
    cartel:
      'Je me souviens de la création de Kiwix en 2007 pour lire Wikipédia hors connexion. Des serveurs du projet Afripedia ont ensuite rejoint des universités francophones de onze pays africains. Dans des écoles tanzaniennes sans accès facile à l’électricité, Kiwix tournait sur des Raspberry Pi.',
    source: releve('Wikipédia, « Kiwix »', 'https://en.wikipedia.org/wiki/Kiwix'),
    trait: plume(
      'M 0 -0.52 Q -0.45 -0.34 -0.92 -0.46 L -0.92 0.4 Q -0.45 0.54 0 0.36 L 0 -0.52 ' +
        'Q 0.45 -0.34 0.92 -0.46 L 0.92 0.4 Q 0.45 0.54 0 0.36',
    ),
    evoque:
      'Un livre ouvert sur deux pages : l’encyclopédie qu’on emporte et qu’on consulte sans réseau.',
  },
  {
    id: 'logement-d-abord-2007',
    salle: 'habiter',
    annee: 2007,
    titre: 'Le logement d’abord en Finlande',
    lieu: 'Finlande',
    qui: 'Gouvernement Vanhanen, programme Housing First',
    cartel:
      'Je me souviens du lancement du Logement d’abord en Finlande en 2007. Une étude du programme estimait l’économie pour la société à au moins 15 000 euros par personne et par an. Pour une personne à la rue, le logement devenait la première étape, accessible sans condition.',
    source: releve('Wikipédia, « Housing First »', 'https://en.wikipedia.org/wiki/Housing_First'),
    trait: plume(
      'M -0.95 -0.72 L -0.6 -0.72 L -0.6 0.12 L -0.74 0.02 L 0 0.74 L 0.28 0.47 ' +
        'L 0.28 0.66 L 0.42 0.66 L 0.42 0.33 L 0.74 0.02 L 0.6 0.12 L 0.6 -0.72 L 0.17 -0.72 ' +
        'L 0.17 -0.12 L -0.17 -0.12 L -0.17 -0.72',
    ),
    evoque:
      'Le trait arrive à une maison, en fait le tour et finit par sa porte : un logement proposé dès le premier jour.',
  },
  {
    id: 'ushahidi-2008',
    salle: 'relier',
    annee: 2008,
    titre: 'Des témoignages sur une carte',
    lieu: 'Nairobi, Kenya',
    qui: 'Erik Hersman, Ory Okolloh, Juliana Rotich et David Kobia',
    cartel:
      'Je me souviens de la carte mise en ligne à Nairobi après l’élection contestée de 2007. Les témoignages sur les violences arrivaient par SMS ou par courriel. Une analyse de la Harvard Kennedy School a relevé que la carte signalait mieux les violences naissantes que les médias kényans, notamment dans les zones rurales.',
    source: releve('Wikipédia, « Ushahidi »', 'https://en.wikipedia.org/wiki/Ushahidi'),
    trait: plume(
      'M -0.6 0.3 L -0.95 0.3 L -0.95 0.8 L -0.25 0.8 L -0.25 0.3 L -0.45 0.3 L -0.66 0.08 ' +
        'C -0.55 -0.45 0 -0.95 0.38 -0.82 L 0.037 -0.104 O 0.38 0.06 0.38 205.583 -25.583 ' +
        'L 0.38 -0.82',
    ),
    evoque:
      'Un message part d’une bulle et suit une route jusqu’à une épingle : chaque témoignage reçu, puis placé sur la carte.',
  },
  {
    id: 'wcag-2-0-2008',
    salle: 'relier',
    annee: 2008,
    titre: 'Des règles pour un web accessible',
    lieu: 'Web',
    qui: 'World Wide Web Consortium (W3C)',
    cartel:
      'Je me souviens de la recommandation WCAG 2.0 publiée par le W3C le 11 décembre 2008. Elle prend en compte les déficiences visuelles, auditives, physiques, cognitives ou neurologiques. Les personnes qui publiaient sur le web avaient des règles communes pour rendre leurs contenus accessibles.',
    source: releve(
      'W3C, « Web Content Accessibility Guidelines 2.0 »',
      'https://www.w3.org/press-releases/2008/wcag20',
    ),
    trait: plume(
      'M 0 0.9 O 0 0 0.9 90 450 L 0 0.66 O 0 0.53 0.13 90 450 L 0 0.38 L -0.55 0.3 ' +
        'L 0.55 0.3 L 0 0.38 L 0 -0.12 L -0.32 -0.62 L 0 -0.12 L 0.32 -0.62',
    ),
    evoque:
      'Un cercle entoure une silhouette aux bras ouverts : le symbole de l’accessibilité, que ces règles ont apporté au web.',
  },
  {
    id: 'reprap-2008',
    salle: 'cabinet',
    annee: 2008,
    titre: 'RepRap imprime les pièces de sa copie',
    lieu: 'Université de Bath',
    qui: 'Adrian Bowyer et Vik Olliver',
    cartel:
      'Je me souviens du 29 mai 2008, à 14 heures UTC : à l’université de Bath, Adrian Bowyer et Vik Olliver ont montré la première RepRap fabriquée par une autre RepRap. Une de ces imprimantes produit environ 70 % de ses propres pièces, et les autres s’achètent facilement. Qui en possédait une pouvait en imprimer une autre pour quelqu’un.',
    source: releve('Projet RepRap, « About RepRap »', 'https://reprap.org/wiki/About'),
    trait: plume(
      'M -0.9 -0.85 L 0.9 -0.85 L 0.9 0.75 L -0.9 0.75 L -0.9 -0.85 L -0.45 -0.85 ' +
        'L -0.45 -0.35 L 0.45 -0.35 L 0.45 -0.14 L 0.33 0.04 L 0.57 0.04 L 0.45 -0.14 ' +
        'L 0.45 0.04 L 0.45 0.75',
    ),
    evoque:
      'Dans le cadre d’une imprimante, la buse dépose le cadre d’une imprimante plus petite : la machine qui fabrique les pièces de sa copie.',
  },
  {
    id: 'cartographes-haiti-2010',
    salle: 'relier',
    annee: 2010,
    titre: 'Une carte pour les secours en Haïti',
    lieu: 'Haïti',
    qui: 'Communauté OpenStreetMap, futurs membres de Humanitarian OpenStreetMap Team',
    cartel:
      'Je me souviens des bénévoles d’OpenStreetMap qui ont cartographié Haïti après le séisme du 12 janvier 2010. Plus de 600 d’entre eux ont dressé le fond de carte en trois semaines. Les organisations de secours en ont fait leur carte de travail.',
    source: releve(
      'Wikipédia, « Humanitarian OpenStreetMap Team »',
      'https://en.wikipedia.org/wiki/Humanitarian_OpenStreetMap_Team',
    ),
    trait: plume(
      'M -0.3 0.68 L -0.9 0.48 L -0.9 -0.62 L -0.3 -0.42 L 0.3 -0.62 L 0.9 -0.42 ' +
        'L 0.9 0.68 L 0.3 0.48 L 0.3 -0.62 L 0.3 0.48 L -0.3 0.68 L -0.3 -0.42 C -0.05 -0.2 0.25 -0.25 0.55 -0.18 ' +
        'L 0.367 0.24 O 0.55 0.32 0.2 203.578 -23.578 L 0.55 -0.18',
    ),
    evoque:
      'Une carte pliée en trois volets, une route, une épingle : la carte des secours que des bénévoles ont dessinée à distance.',
  },
  {
    id: 'liter-of-light-2011',
    salle: 'habiter',
    annee: 2011,
    titre: 'Une bouteille pour éclairer la maison',
    lieu: 'San Pedro, Philippines',
    qui: 'Illac Diaz et la fondation MyShelter',
    cartel:
      'Je me souviens des bouteilles que Liter of Light a installées dans des toits de tôle aux Philippines en 2011. Tout était parti d’un seul charpentier, à San Pedro, et dix mille bouteilles étaient posées en juillet. Une bouteille d’eau d’un litre et demi donnait aux occupants autant de lumière qu’une ampoule de 40 à 60 watts.',
    source: releve('Wikipédia, « Liter of Light »', 'https://en.wikipedia.org/wiki/Liter_of_Light'),
    trait: plume(
      'M -0.95 0.05 L -0.3 0.05 L -0.3 0.2 C -0.3 0.4 -0.12 0.45 -0.12 0.6 L -0.12 0.8 ' +
        'L 0.12 0.8 L 0.12 0.6 C 0.12 0.45 0.3 0.4 0.3 0.2 L 0.3 -0.52 Q 0.3 -0.65 0.18 -0.65 ' +
        'L 0 -0.65 L 0.6 -0.82 L 0 -0.65 L 0.32 -0.95 L 0 -0.65 L 0 -1 L 0 -0.65 ' +
        'L -0.32 -0.95 L 0 -0.65 L -0.6 -0.82 L 0 -0.65 L -0.18 -0.65 Q -0.3 -0.65 -0.3 -0.52 ' +
        'L -0.3 0.05 L 0.95 0.05',
    ),
    evoque:
      'Une bouteille d’eau traverse le toit et rayonne dans la pièce : la lumière du jour, sans électricité.',
  },
  {
    id: 'saut-stratospherique-2012',
    salle: 'explorer',
    annee: 2012,
    titre: 'Un saut depuis la stratosphère',
    lieu: 'Nouveau-Mexique, États-Unis',
    qui: 'Felix Baumgartner',
    cartel:
      'Je me souviens du 14 octobre 2012, quand un ballon à hélium a porté Felix Baumgartner à près de 39 kilomètres d’altitude. Les frères Montgolfier avaient construit le leur à Annonay, en 1783. En sautant, Baumgartner a franchi le mur du son en chute libre.',
    source: releve(
      'Wikipédia, « Red Bull Stratos » ; pour Annonay, « Balloon (aeronautics) »',
      'https://en.wikipedia.org/wiki/Red_Bull_Stratos',
    ),
    trait: plume(
      'M -0.35 -0.08 C -0.62 0.02 -0.76 0.24 -0.74 0.46 O -0.35 0.46 0.39 180 0 ' +
        'C 0.06 0.24 -0.08 0.02 -0.35 -0.08 L -0.35 -0.26 L -0.48 -0.26 L -0.48 -0.48 ' +
        'L -0.22 -0.48 L -0.22 -0.26 L -0.35 -0.26 C -0.05 -0.15 0.5 -0.3 0.62 -0.95',
    ),
    evoque:
      'Un ballon soulève sa nacelle, puis le trait plonge : le saut depuis la stratosphère, jusqu’au sol.',
  },
  {
    id: 'g0v-2012',
    salle: 'relier',
    annee: 2012,
    titre: 'Le budget de Taïwan en formes',
    lieu: 'Academia Sinica, Taïwan',
    qui: 'Chia-liang Kao, ipa, kirby et la communauté g0v',
    cartel:
      'Je me souviens de la naissance de g0v à Taïwan et de son hackathon du 1er décembre 2012 à l’Academia Sinica. Son projet Budget Maps donnait à chaque organisme public une forme proportionnelle à ses dépenses. Les internautes pouvaient ainsi comparer les budgets d’un coup d’œil.',
    source: releve('Wikipédia, « G0v »', 'https://en.wikipedia.org/wiki/G0v'),
    trait: plume(
      'M 0.148 0.133 O -0.35 -0.1 0.55 25 385 O 0.466 0.281 0.35 205 565 O -0.35 -0.1 0.55 25 -20 ' +
        'O 0.374 -0.363 0.22 160 520',
    ),
    evoque:
      'Trois bulles de tailles différentes se touchent, comme les postes du budget taïwanais que g0v a dessinés en cercles.',
  },
  {
    id: 'raspberry-pi-2012',
    salle: 'cabinet',
    annee: 2012,
    titre: 'Un ordinateur à 35 dollars',
    lieu: 'Cambridge',
    qui: 'Eben Upton et la fondation Raspberry Pi',
    cartel:
      'Je me souviens de la mise en vente du Raspberry Pi le 29 février 2012. Le micro-ordinateur coûtait 35 dollars. Eben Upton et la fondation voulaient changer la façon d’enseigner l’informatique aux élèves.',
    source: releve(
      'Raspberry Pi, « Happy birthday, Raspberry Pi! »',
      'https://www.raspberrypi.com/news/happy-birthday-2018/',
    ),
    trait: plume(
      'M -0.75 -0.6 L 0.75 -0.6 Q 0.9 -0.6 0.9 -0.45 L 0.9 0.45 Q 0.9 0.6 0.75 0.6 ' +
        'L 0.5 0.6 L 0.5 0.74 L 0.36 0.74 L 0.36 0.6 L 0.22 0.6 L 0.22 0.74 L 0.08 0.74 ' +
        'L 0.08 0.6 L -0.06 0.6 L -0.06 0.74 L -0.2 0.74 L -0.2 0.6 L -0.75 0.6 Q -0.9 0.6 -0.9 0.45 ' +
        'L -0.9 -0.45 Q -0.9 -0.6 -0.75 -0.6 L -0.5 -0.3 L -0.3 -0.3 L -0.3 0.22 ' +
        'L 0.22 0.22 L 0.22 -0.3 L -0.3 -0.3',
    ),
    evoque:
      'Une petite carte, ses broches et sa puce : l’ordinateur grand comme une carte de crédit, vendu 35 dollars.',
  },
  {
    id: 'bras-imprime-nuba-2013',
    salle: 'soigner',
    annee: 2013,
    titre: 'Un bras imprimé dans les monts Nuba',
    lieu: 'Monts Nuba, Soudan',
    qui: 'Mick Ebeling, Not Impossible Labs, et le docteur Tom Catena',
    cartel:
      'Je me souviens du bras imprimé pour Daniel Omar dans les monts Nuba en 2013. Il fallait environ six heures d’impression par bras. Avec sa prothèse, Daniel a pu manger seul pour la première fois en deux ans.',
    source: releve(
      'Not Impossible Labs, « Project Daniel »',
      'https://www.notimpossible.com/projects/project-daniel',
    ),
    trait: plume(
      'M -0.3 -0.95 L -0.3 -0.4 C -0.45 -0.3 -0.7 -0.15 -0.78 0.05 Q -0.83 0.2 -0.7 0.18 ' +
        'C -0.6 0.06 -0.45 -0.04 -0.36 0 L -0.38 0.52 Q -0.38 0.66 -0.28 0.66 Q -0.18 0.66 -0.18 0.52 ' +
        'L -0.17 0.14 L -0.15 0.66 Q -0.15 0.8 -0.05 0.8 Q 0.05 0.8 0.05 0.66 L 0.06 0.14 ' +
        'L 0.08 0.57 Q 0.08 0.71 0.18 0.71 Q 0.28 0.71 0.28 0.57 L 0.29 0.1 L 0.31 0.34 ' +
        'Q 0.31 0.46 0.39 0.46 Q 0.47 0.46 0.47 0.34 L 0.45 -0.05 C 0.43 -0.25 0.33 -0.3 0.3 -0.4 ' +
        'L 0.3 -0.95 L -0.3 -0.95',
    ),
    evoque:
      'Une main ouverte au bout de l’avant-bras : le geste que la prothèse imprimée a rendu à Daniel.',
  },
  {
    id: 'homo-naledi-2013',
    salle: 'explorer',
    annee: 2013,
    titre: 'Au fond de la grotte Rising Star',
    lieu: 'Grotte Rising Star, Afrique du Sud',
    qui: 'Rick Hunter, Steven Tucker, Lee Berger et les six « astronautes souterraines »',
    cartel:
      'Je me souviens des fossiles repérés par Rick Hunter et Steven Tucker dans la grotte Rising Star en 2013. Pour atteindre la chambre Dinaledi, il fallait franchir un passage étroit et descendre douze mètres à la verticale. Lee Berger a réuni six femmes assez menues pour se faufiler jusqu’aux ossements : on les a surnommées les astronautes souterraines.',
    source: releve('Wikipédia, « Homo naledi »', 'https://en.wikipedia.org/wiki/Homo_naledi'),
    trait: plume(
      'M -0.35 -0.42 L -0.35 -0.78 L -0.175 -0.78 L -0.175 -0.6 L -0.175 -0.78 ' +
        'L 0 -0.78 L 0 -0.6 L 0 -0.78 L 0.175 -0.78 L 0.175 -0.6 L 0.175 -0.78 L 0.35 -0.78 ' +
        'L 0.35 -0.42 C 0.72 -0.32 0.8 0 0.78 0.25 C 0.75 0.72 0.38 0.92 0 0.92 C -0.38 0.92 -0.75 0.72 -0.78 0.25 ' +
        'C -0.8 0 -0.72 -0.32 -0.35 -0.42 L -0.1 -0.3 L 0 -0.06 L 0.1 -0.3 L -0.1 -0.3 ' +
        'L -0.12 0.16 O -0.33 0.16 0.21 0 360 L 0.12 0.16 O 0.33 0.16 0.21 180 540',
    ),
    evoque:
      'Un crâne vu de face, ses orbites, son nez et ses dents : celui d’Homo naledi, retrouvé au fond de la grotte Rising Star.',
  },
  {
    id: 'ecole-flottante-makoko-2013',
    salle: 'habiter',
    annee: 2013,
    titre: 'L’école flottante de Makoko',
    lieu: 'Makoko, Lagos, Nigeria',
    qui: 'Kunlé Adeyemi (NLÉ)',
    cartel:
      'Je me souviens de l’école en bois construite à Makoko par Kunlé Adeyemi en 2013. Elle flottait sur environ 250 barils en plastique. Les occupants avaient quitté le bâtiment trois mois avant qu’il s’effondre sous la pluie, le 7 juin 2016, sans faire de blessé.',
    source: releve(
      'Wikipédia, « Makoko Floating School »',
      'https://en.wikipedia.org/wiki/Makoko_Floating_School',
    ),
    trait: plume(
      'M -0.95 -0.5 L -0.6 -0.5 O -0.45 -0.5 0.15 180 360 O -0.15 -0.5 0.15 180 360 ' +
        'O 0.15 -0.5 0.15 180 360 O 0.45 -0.5 0.15 180 360 L 0.95 -0.5 L 0.8 -0.38 ' +
        'L -0.8 -0.38 L 0 0.78 L 0.8 -0.38 L 0.552 -0.02 L -0.552 -0.02 L -0.304 0.34 ' +
        'L 0.304 0.34',
    ),
    evoque:
      'Un toit en A à trois étages, posé sur une rangée de barils : l’école de Makoko, qui flotte sur la lagune.',
  },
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
    trait: signal(),
    evoque:
      "Une onde qui se resserre et s'amplifie, puis s'éteint : le signal mesuré, dont la fréquence monte de 35 à 150 hertz en deux dixièmes de seconde.",
  },
  {
    id: 'cuba-vih-2015',
    salle: 'soigner',
    annee: 2015,
    titre: 'Cuba et le VIH mère-enfant',
    lieu: 'La Havane, Cuba',
    qui: 'Ministère de la Santé de Cuba, OMS et OPS',
    cartel:
      'Je me souviens du 30 juin 2015, quand l’OMS a validé l’élimination à Cuba de la transmission du VIH et de la syphilis de la mère à l’enfant. Une mission d’experts avait visité l’île en mars. En 2013, deux bébés étaient nés avec le VIH et trois avec la syphilis congénitale.',
    source: releve(
      'OMS, « WHO validates elimination of mother-to-child transmission of HIV and syphilis in Cuba »',
      'https://www.who.int/news/item/30-06-2015-who-validates-elimination-of-mother-to-child-transmission-of-hiv-and-syphilis-in-cuba',
    ),
    trait: plume(
      'M 0 -0.8 C -0.35 -0.45 -0.95 -0.1 -0.9 0.35 C -0.85 0.8 -0.25 0.9 0 0.5 ' +
        'C 0.25 0.9 0.85 0.8 0.9 0.35 C 0.95 -0.1 0.35 -0.45 0 -0.8 L 0 -0.32 C -0.14 -0.18 -0.38 -0.04 -0.36 0.14 ' +
        'C -0.34 0.32 -0.1 0.36 0 0.2 C 0.1 0.36 0.34 0.32 0.36 0.14 C 0.38 -0.04 0.14 -0.18 0 -0.32',
    ),
    evoque:
      'Un grand cœur en abrite un petit : la mère a transmis la vie à son enfant, et pas le virus.',
  },
  {
    id: 'expresso-espace-2015',
    salle: 'explorer',
    annee: 2015,
    titre: 'Le premier expresso dans l’espace',
    lieu: 'Station spatiale internationale',
    qui: 'Samantha Cristoforetti, Argotec, Lavazza et Agence spatiale italienne',
    cartel:
      'Je me souviens du 3 mai 2015, à 12 h 44 GMT : Samantha Cristoforetti a bu le premier expresso préparé dans l’espace. Elle avait enfilé un uniforme de Star Trek, et la tasse, imprimée en 3D, avait été dessinée pour l’apesanteur. Ce jour-là, on a su comment un liquide brûlant sous pression se comporte là-haut.',
    source: releve(
      'Guinness World Records, « First espresso machine in space »',
      'https://www.guinnessworldrecords.com/world-records/414603-first-espresso-machine-in-space',
    ),
    trait: plume(
      'M 0.1 0.95 C 0.45 0.82 -0.2 0.68 0.15 0.52 C 0.35 0.42 0.45 0.3 0.48 0.15 ' +
        'C 0.48 -0.1 0.45 -0.4 0.32 -0.62 C 0.55 -0.6 0.85 -0.62 0.88 -0.6 C 0.6 -0.85 -0.6 -0.85 -0.88 -0.6 ' +
        'L -0.32 -0.62 C -0.45 -0.4 -0.47 -0.2 -0.47 -0.05 C -0.82 0.0 -0.82 -0.35 -0.45 -0.32 ' +
        'C -0.47 -0.2 -0.47 -0.1 -0.48 0.15 L 0.48 0.15',
    ),
    evoque:
      'Une tasse sur sa soucoupe, et la vapeur qui flotte au-dessus : le premier expresso préparé en orbite.',
  },
  {
    id: 'hepatite-c-egypte-2018',
    salle: 'soigner',
    annee: 2018,
    titre: 'Le dépistage de l’hépatite C en Égypte',
    lieu: 'Égypte',
    qui: 'Ministère de la Santé d’Égypte, campagne « 100 millions de vies saines »',
    cartel:
      'Je me souviens de la campagne égyptienne contre l’hépatite C lancée en 2018. Plus de 60 millions de personnes ont passé un test rapide et 2,2 millions avaient des anticorps. Les personnes dépistées pouvaient se faire traiter gratuitement et le taux de guérison a dépassé 98 %.',
    source: releve(
      'OMS, « Access to treatment and care for all: the path to eliminate hepatitis C in Egypt »',
      'https://www.who.int/news-room/feature-stories/detail/access-to-treatment-and-care-for-all--the-path-to-eliminate-hepatitis-c-in-egypt',
    ),
    trait: plume(
      'M -0.75 -0.38 L 0.75 -0.38 Q 0.9 -0.38 0.9 -0.23 L 0.9 0.23 Q 0.9 0.38 0.75 0.38 ' +
        'L -0.75 0.38 Q -0.9 0.38 -0.9 0.23 L -0.9 -0.23 Q -0.9 -0.38 -0.75 -0.38 ' +
        'L -0.55 -0.14 O -0.55 0 0.14 -90 270 L -0.05 -0.14 L 0.62 -0.14 L 0.62 0.14 ' +
        'L -0.05 0.14 L -0.05 -0.14 L 0.15 -0.14 L 0.15 0.14 L 0.4 0.14 L 0.4 -0.14',
    ),
    evoque:
      'Une cassette de test, son puits et sa fenêtre où apparaissent deux traits : la lecture du dépistage rapide.',
  },
  {
    id: 'gorille-de-montagne-2018',
    salle: 'reparer',
    annee: 2018,
    titre: 'Le gorille de montagne remonte',
    lieu: 'Rwanda, Ouganda et RD Congo',
    qui: 'UICN, gardes et vétérinaires',
    cartel:
      'Je me souviens du 14 novembre 2018, quand l’UICN a reclassé le gorille de montagne d’« en danger critique » à « en danger ». Des vétérinaires retiraient les pièges dans la forêt. Entre ces soins et les patrouilles contre le braconnage, la population est passée d’environ 680 gorilles en 2008 à plus de mille en 2018.',
    source: releve(
      'UICN, « Fin whale, mountain gorilla recovering thanks to conservation action »',
      'https://iucn.org/news/species/201811/fin-whale-mountain-gorilla-recovering-thanks-conservation-action-iucn-red-list',
    ),
    trait: plume(
      'M 0 -0.86 C -0.5 -0.86 -0.68 -0.55 -0.6 -0.3 C -0.86 -0.22 -0.86 0.16 -0.6 0.2 ' +
        'C -0.58 0.58 -0.3 0.9 0 0.9 C 0.3 0.9 0.58 0.58 0.6 0.2 C 0.86 0.16 0.86 -0.22 0.6 -0.3 ' +
        'C 0.68 -0.55 0.5 -0.86 0 -0.86 L 0 -0.62 C -0.2 -0.62 -0.3 -0.55 -0.32 -0.42 ' +
        'C -0.42 -0.2 -0.3 0.0 -0.1 -0.05 L 0.1 -0.05 C 0.3 0.0 0.42 -0.2 0.32 -0.42 ' +
        'C 0.3 -0.55 0.2 -0.62 0 -0.62 L 0 -0.05 L 0 0.12 C -0.15 0.25 -0.35 0.25 -0.48 0.18 ' +
        'Q -0.3 0.08 -0.15 0.14 L 0.15 0.14 Q 0.3 0.08 0.48 0.18 C 0.35 0.25 0.15 0.25 0 0.12',
    ),
    evoque:
      'Le visage d’un gorille de montagne, sa crête, son arcade et son museau : une espèce qui recommence à compter des petits.',
  },
  {
    id: 'yacouba-sawadogo-2018',
    salle: 'reparer',
    annee: 2018,
    titre: 'La forêt de Yacouba Sawadogo',
    lieu: 'Gourga, province du Yatenga, Burkina Faso',
    qui: 'Yacouba Sawadogo',
    cartel:
      'Je me souviens du Right Livelihood Award décerné à Yacouba Sawadogo en 2018. Dans les trous du zaï, le fumier attirait les termites qui ameublissaient la terre. Près de Gourga, Sawadogo avait ainsi fait renaître une forêt qu’il appelait Bangr-Raaga.',
    source: releve(
      'Wikipédia, « Yacouba Sawadogo »',
      'https://en.wikipedia.org/wiki/Yacouba_Sawadogo',
    ),
    trait: plume(
      'M -0.95 -0.62 L -0.85 -0.62 L -0.83 -0.62 O -0.72 -0.62 0.11 180 360 L -0.52 -0.62 ' +
        'L -0.52 -0.3 O -0.52 -0.16 0.14 -90 270 L -0.52 -0.62 L -0.38 -0.62 O -0.27 -0.62 0.11 180 360 ' +
        'L -0.04 -0.62 L -0.04 -0.14 O -0.04 0.08 0.22 -90 270 L -0.04 -0.62 L 0.13 -0.62 ' +
        'O 0.24 -0.62 0.11 180 360 L 0.52 -0.62 L 0.52 0 O 0.52 0.3 0.3 -90 270 L 0.52 -0.62 ' +
        'L 0.95 -0.62',
    ),
    evoque:
      'Le trait creuse des fosses dans la terre sèche, et des arbres de plus en plus grands en sortent : la forêt de Yacouba Sawadogo.',
  },
  {
    id: 'comete-borissov-2019',
    salle: 'explorer',
    annee: 2019,
    titre: 'La comète de Borissov',
    lieu: 'Observatoire MARGO, Nauchnyj, Crimée',
    qui: 'Guennadi Borissov',
    cartel:
      'Je me souviens du 30 août 2019, quand Guennadi Borissov a repéré un objet au mouvement inhabituel. Il utilisait un télescope de 65 centimètres qu’il avait construit lui-même. Pour l’astronome amateur, cette huitième comète était aussi la première comète interstellaire jamais observée.',
    source: releve('Wikipédia, « 2I/Borisov »', 'https://en.wikipedia.org/wiki/2I/Borisov'),
    trait: plume(
      'M -0.92 0.8 C -0.4 0.45 0.05 0.05 0.42 -0.29 O 0.55 -0.42 0.18 135 495 C 0.0 -0.1 -0.45 0.15 -0.9 0.3 ' +
        'C -0.45 0.05 0.0 -0.25 0.4 -0.5',
    ),
    evoque:
      'Une tête lumineuse traîne une queue en trois brins : la première comète venue d’une autre étoile.',
  },
  {
    id: 'sanctuaire-palau-2020',
    salle: 'reparer',
    annee: 2020,
    titre: 'Le sanctuaire marin de Palau',
    lieu: 'Palau, Pacifique',
    qui: 'Gouvernement de Thomas Remengesau',
    cartel:
      'Je me souviens de l’entrée en vigueur des restrictions du sanctuaire marin de Palau en 2020. La pêche commerciale et l’exploitation minière étaient interdites sur 80 % de la zone. Les 20 % restants étaient laissés à la pêche du pays.',
    source: releve(
      'Wikipédia, « Palau National Marine Sanctuary »',
      'https://en.wikipedia.org/wiki/Palau_National_Marine_Sanctuary',
    ),
    trait: plume(
      'M 0.9 0.0 C 0.6 0.5 0.0 0.5 -0.45 0.05 L -0.88 0.42 Q -0.72 0.0 -0.88 -0.42 ' +
        'L -0.45 -0.05 C 0.0 -0.5 0.6 -0.5 0.9 0.0 C 0.7 0.0 0.55 -0.05 0.45 -0.25 ' +
        'C 0.42 -0.05 0.42 0.1 0.45 0.28 O 0.58 0.14 0.06 180 540',
    ),
    evoque:
      'Un poisson tracé d’un seul geste : la vie qui revient dans la zone où Palau a interdit la pêche.',
  },
  {
    id: 'eleclink-2022',
    salle: 'relier',
    annee: 2022,
    titre: 'Un câble électrique sous la Manche',
    lieu: 'Coquelles et Folkestone, tunnel sous la Manche',
    qui: 'ElecLink, RTE et National Grid',
    cartel:
      'Je me souviens de la mise en service d’ElecLink en mai 2022. Le câble court sur 52 kilomètres dans le tunnel sous la Manche. Avec cette liaison d’un gigawatt, exploitée en lien avec RTE et National Grid, l’électricité passait entre la France et le Royaume-Uni.',
    source: releve(
      'Getlink, « ElecLink goes live and looks forward to its first auctions », 20 mai 2022',
      'https://press.getlinkgroup.com/news/eleclink-goes-live-and-looks-forward-its-first-auctions-8324-0791e.html',
    ),
    trait: plume(
      'M -0.95 0.2 L -0.55 0.2 L -0.45 0.0 Q -0.3 0.1 -0.15 0.0 Q 0.0 -0.1 0.15 0.0 ' +
        'Q 0.3 0.1 0.45 0.0 L 0.55 0.2 L 0.8 0.2 L 0.8 -0.5 L -0.8 -0.5 L -0.8 0.35 ' +
        'L -0.6 0.62 L -0.74 0.62 L -0.55 0.92',
    ),
    evoque:
      'Un câble descend sous une rive, passe sous la mer et remonte de l’autre côté, où il rallume l’éclair : l’électricité qui traverse la Manche.',
  },
  {
    id: 'vaccin-r21-nanoro-2023',
    salle: 'soigner',
    annee: 2023,
    titre: 'Le vaccin R21 essayé à Nanoro',
    lieu: 'Nanoro, Burkina Faso, et Ghana',
    qui: 'Halidou Tinto, université d’Oxford et Serum Institute of India',
    cartel:
      'Je me souviens de l’autorisation du vaccin R21 contre le paludisme au Ghana en 2023. À Nanoro, au Burkina Faso, Halidou Tinto était l’investigateur principal de l’essai. Mené auprès d’environ 4 800 enfants dans quatre pays africains, cet essai a montré que le vaccin les protégeait.',
    source: releve('Wikipédia, « R21/Matrix-M »', 'https://en.wikipedia.org/wiki/R21/Matrix-M'),
    trait: plume(
      'M -0.95 0.24 L -0.95 -0.24 L -0.95 0 L -0.58 0 L -0.58 0.2 L 0.45 0.2 L 0.45 0.06 ' +
        'L 0.6 0.06 L 0.6 0 L 0.97 0 L 0.6 0 L 0.6 -0.06 L 0.45 -0.06 L 0.45 -0.2 ' +
        'L 0.22 -0.2 L 0.22 -0.06 L 0.22 -0.2 L -0.02 -0.2 L -0.02 -0.06 L -0.02 -0.2 ' +
        'L -0.26 -0.2 L -0.26 -0.06 L -0.26 -0.2 L -0.58 -0.2 L -0.58 0',
    ),
    evoque:
      'Une seringue, son piston, ses graduations et son aiguille : le vaccin contre le paludisme essayé à Nanoro.',
  },
  {
    id: 'traite-haute-mer-2023',
    salle: 'reparer',
    annee: 2023,
    titre: 'Un traité pour la haute mer',
    lieu: 'New York',
    qui: 'États membres de l’ONU, accord BBNJ',
    cartel:
      'Je me souviens de l’adoption du traité sur la haute mer le 19 juin 2023. Le Maroc a été le soixantième État à le ratifier. Avec son entrée en vigueur le 17 janvier 2026, les États pouvaient créer des aires marines protégées dans les eaux hors juridiction nationale.',
    source: releve(
      'Wikipédia, « High Seas Treaty »',
      'https://en.wikipedia.org/wiki/High_Seas_Treaty',
    ),
    trait: plume(
      'M -0.95 -0.55 Q -0.8 -0.4 -0.65 -0.55 Q -0.5 -0.7 -0.35 -0.55 Q -0.25 -0.45 -0.15 -0.55 ' +
        'C -0.1 -0.2 -0.05 0.1 -0.1 0.3 C -0.4 0.35 -0.7 0.5 -0.85 0.82 C -0.5 0.75 -0.2 0.66 0 0.5 ' +
        'C 0.2 0.66 0.5 0.75 0.85 0.82 C 0.7 0.5 0.4 0.35 0.1 0.3 C 0.05 0.1 0.1 -0.2 0.15 -0.55 ' +
        'Q 0.25 -0.45 0.35 -0.55 Q 0.5 -0.7 0.65 -0.55 Q 0.8 -0.4 0.95 -0.55',
    ),
    evoque:
      'Une queue de baleine sort des vagues, au large : la haute mer, que ce traité protège enfin.',
  },
  {
    id: 'dreeft-concours-lepine-2023',
    salle: 'cabinet',
    annee: 2023,
    titre: 'Des roues qui freinent en arrière',
    lieu: 'Foire de Paris',
    qui: 'Colin Gallois et Lancelot Durand',
    cartel:
      'Je me souviens du dimanche 7 mai 2023, quand le concours Lépine a remis le prix du Président de la République à Colin Gallois et Lancelot Durand pour Dreeft. Leur paire de roues, adaptable à tout fauteuil roulant manuel, freine par rétropédalage. On ralentit sans se frotter la main sur la main courante, avec cinq fois moins d’efforts selon les organisateurs.',
    source: releve(
      'L’Info durable, « Le concours Lépine récompense un système de freinage de fauteuils roulants », 7 mai 2023',
      'https://www.linfodurable.fr/le-concours-lepine-recompense-un-systeme-de-freinage-de-fauteuils-roulants-38317',
    ),
    trait: plume(
      'M 0 0.85 O 0 0 0.85 90 450 L 0 0.55 O 0 0 0.55 90 -160 L -0.354 -0.32 L -0.517 -0.188 ' +
        'L -0.557 -0.394',
    ),
    evoque:
      'Une roue, et une flèche qui tourne en arrière à l’intérieur : le geste qui freine le fauteuil en poussant la main courante vers l’arrière.',
  },
  {
    id: 'neoliner-origin-2025',
    salle: 'reparer',
    annee: 2025,
    titre: 'Un cargo à voile vers l’Atlantique',
    lieu: 'Saint-Nazaire et Atlantique',
    qui: 'Neoline et Chantiers de l’Atlantique',
    cartel:
      'Je me souviens du Neoliner Origin qui se préparait, en octobre 2025, à sa première traversée de l’Atlantique. Ses deux gréements SolidSail, mis au point à Saint-Nazaire par les Chantiers de l’Atlantique, portaient des voiles en panneaux composites sur des mâts inclinables. Pour l’armateur Neoline, le vent pouvait servir à transporter du fret.',
    source: releve(
      'Le Journal des Entreprises, « Le cargo à voile Neoliner Origin s’apprête à prendre la mer pour sa première transatlantique »',
      'https://www.lejournaldesentreprises.com/article/le-cargo-voile-neoliner-origin-sapprete-prendre-la-mer-pour-sa-premiere-transatlantique-2128528',
    ),
    trait: plume(
      'M 0.35 -0.45 L 0.92 -0.45 L 0.72 -0.75 L -0.8 -0.75 L -0.95 -0.45 L -0.25 -0.45 ' +
        'L -0.25 0.88 L -0.62 0.8 C -0.76 0.3 -0.76 0.0 -0.66 -0.3 L -0.25 -0.3 L -0.25 -0.45 ' +
        'L 0.35 -0.45 L 0.35 0.72 L 0.0 0.65 C -0.12 0.25 -0.12 0.0 -0.05 -0.3 L 0.35 -0.3',
    ),
    evoque:
      'Deux grandes voiles au-dessus d’une coque : le cargo qui traverse l’Atlantique poussé par le vent.',
  },
  {
    id: 'apophis-2031',
    salle: 'cabinet',
    annee: 2031,
    titre: 'Le soir où Apophis est passé',
    lieu: 'Au plus près de la Terre',
    qui: 'Agence spatiale européenne, mission Ramses, et JAXA',
    cartel:
      'Je me souviens qu’en 2031, deux ans après, la maîtresse nous a remontré en classe le passage d’Apophis du 13 avril 2029. Sur l’écran, elle a arrêté l’animation au moment où les deux trajectoires se frôlaient. Mon voisin a enfin osé effacer la croix qu’il avait mise sur la Terre.',
    ancre: releve(
      'Wikipédia, « Ramses (spacecraft) », mission de l’Agence spatiale européenne',
      'https://en.wikipedia.org/wiki/Ramses_(spacecraft)',
    ),
    trait: plume(
      'M -0.95 0.75 C -0.6 0.3 -0.4 0.07 -0.15 0.07 O -0.15 -0.35 0.42 90 -270 ' +
        'C 0.15 0.07 0.4 0.2 0.62 0.45 O 0.72 0.55 0.13 225 585',
    ),
    evoque:
      'Une course frôle le cercle de la Terre et s’en va : Apophis, passé tout près, puis reparti.',
  },
  {
    id: 'dernier-ver-de-guinee-2032',
    salle: 'soigner',
    annee: 2032,
    titre: 'Le dernier ver de Guinée',
    lieu: 'Tchad',
    qui: 'OMS et Centre Carter',
    cartel:
      'Je me souviens de l’annonce de la disparition du ver de Guinée. Dans le dispensaire, l’infirmière a fermé le registre des cas et passé la paume sur sa couverture. Elle a rangé le cahier sur l’étagère et fait signe à la personne suivante.',
    ancre: releve(
      'OMS, « Ending neglected tropical diseases together towards 2030 », cibles 2021–2030',
      'https://www.who.int/teams/control-of-neglected-tropical-diseases/ending-ntds-together-towards-2030/targets',
    ),
    trait: plume(
      'M 0 -0.95 L 0 0.88 C 0.5 0.82 0.5 0.56 0 0.5 C -0.5 0.44 -0.5 0.2 0 0.14 ' +
        'C 0.5 0.08 0.5 -0.16 0 -0.22 C -0.5 -0.28 -0.5 -0.52 0 -0.58 C 0.42 -0.63 0.38 -0.84 0.1 -0.86',
    ),
    evoque:
      'Un fil s’enroule autour d’un bâton, le geste qui extrayait le ver, jusqu’au tout dernier.',
  },
  {
    id: 'identite-pour-tous-2033',
    salle: 'relier',
    annee: 2033,
    titre: 'Plus personne sans papiers d’identité',
    lieu: 'États membres de l’ONU',
    qui: 'Organisation des Nations unies, ODD 16, cible 16.9',
    cartel:
      'Je me souviens du jour où la dernière personne de notre quartier a reçu ses papiers d’identité. Elle a lissé du pouce le coin de l’acte de naissance. Au guichet de l’école, elle a pu inscrire sa fille en présentant le document.',
    ancre: releve(
      'Wikipédia, « Sustainable Development Goal 16 », cible 16.9 des Nations unies',
      'https://en.wikipedia.org/wiki/Sustainable_Development_Goal_16',
    ),
    trait: plume(
      'M -0.65 -0.35 L -0.65 0.38 L -0.1 0.38 L -0.1 -0.35 L -0.65 -0.35 L -0.58 -0.35 ' +
        'C -0.58 -0.12 -0.5 -0.07 -0.375 -0.06 O -0.375 0.07 0.13 -90 270 C -0.25 -0.07 -0.17 -0.12 -0.17 -0.35 ' +
        'L -0.1 -0.35 C 0.05 -0.1 0.15 -0.45 0.25 -0.2 C 0.32 0.0 0.4 -0.45 0.5 -0.25 ' +
        'C 0.58 -0.1 0.65 -0.3 0.78 -0.3 L 0.78 -0.58 L 0.9 -0.58 L 0.9 0.58 L -0.9 0.58 ' +
        'L -0.9 -0.58 L 0.78 -0.58',
    ),
    evoque:
      'Une carte d’identité, sa photo et sa signature : le document enfin remis à chacun, au guichet.',
  },
  {
    id: 'aires-protegees-kunming-montreal-2034',
    salle: 'reparer',
    annee: 2034,
    titre: 'Près d’un tiers de la planète protégé',
    lieu: 'Zones terrestres et marines',
    qui: 'Parties à la Convention sur la diversité biologique',
    cartel:
      'Je me souviens du jour où presque la moitié de la planète s’est retrouvée sous protection. Sur la carte du village, la nouvelle zone protégée rejoignait celle d’à côté par un bras de rivière. Une habitante a enfin pu signaler les obstacles au passage des animaux sur les deux berges.',
    ancre: releve(
      'Convention sur la diversité biologique, « Kunming-Montreal Global Biodiversity Framework Targets », cible 3',
      'https://www.cbd.int/gbf/targets',
    ),
    trait: plume(
      'M -0.425 0.736 L 0 0 C 0.05 0.35 0.3 0.55 0.52 0.5 C 0.5 0.25 0.3 0.05 0 0 ' +
        'L 0.85 0 O 0 0 0.85 0 360',
    ),
    evoque: 'Un cercle dont un tiers porte une feuille : la part de la planète désormais protégée.',
  },
  {
    id: 'dragonfly-sur-titan-2035',
    salle: 'explorer',
    annee: 2035,
    titre: 'Un drone vole sur Titan',
    lieu: 'Mars',
    qui: 'NASA, Johns Hopkins APL et Elizabeth Turtle',
    cartel:
      'Je me souviens du vol de Dragonfly sur Titan. Sur l’écran de la salle de classe, l’ombre de l’appareil s’est détachée de celle des cailloux. Une élève a déplacé l’épingle du drone sur sa carte et dessiné le trajet à la main.',
    ancre: releve(
      'NASA, « NASA’s Dragonfly Rotorcraft Mission to Saturn’s Moon Titan Confirmed »',
      'https://science.nasa.gov/missions/dragonfly/nasas-dragonfly-rotorcraft-mission-to-saturns-moon-titan-confirmed/',
    ),
    trait: plume(
      'M -0.95 -0.7 Q -0.62 -0.45 -0.3 -0.7 Q 0 -0.9 0.3 -0.7 Q 0.62 -0.45 0.95 -0.7 ' +
        'C 0.95 -0.3 0.65 -0.02 0.25 0.05 L -0.25 0.05 L -0.25 0.28 L 0.25 0.28 L 0.25 0.05 ' +
        'L 0.25 0.28 L 0.6 0.42 L 0.6 0.55 L 0.28 0.55 C 0.28 0.643 0.92 0.643 0.92 0.55 ' +
        'C 0.92 0.457 0.28 0.457 0.28 0.55 L 0.6 0.55 L 0.6 0.42 L 0.25 0.28 L -0.25 0.28 ' +
        'L -0.6 0.42 L -0.6 0.55 L -0.92 0.55 C -0.92 0.643 -0.28 0.643 -0.28 0.55 ' +
        'C -0.28 0.457 -0.92 0.457 -0.92 0.55 L -0.6 0.55 L -0.6 0.42 L -0.25 0.28 ' +
        'L -0.25 0.05 L -0.32 -0.12',
    ),
    evoque:
      'Un drone à rotors s’élève au-dessus des dunes : Dragonfly, en vol d’un site à l’autre de Titan.',
  },
  {
    id: 'eau-au-robinet-2036',
    salle: 'habiter',
    annee: 2036,
    titre: 'L’eau au robinet, partout',
    lieu: 'États membres de l’ONU',
    qui: 'Organisation des Nations unies, ODD 6',
    cartel:
      'Je me souviens du jour où l’eau potable est arrivée au robinet de la dernière maison du village. Le verre posé dessous a vibré quand le filet d’eau a touché le fond. Le lendemain, sa propriétaire a laissé son bidon près de la porte et est partie directement au marché.',
    ancre: releve(
      'Wikipédia, « Sustainable Development Goal 6 », objectif des Nations unies sur l’eau',
      'https://en.wikipedia.org/wiki/Sustainable_Development_Goal_6',
    ),
    trait: plume(
      'M -0.32 -0.2 L -0.24 -0.92 L 0.24 -0.92 L 0.32 -0.2 L 0.29 -0.45 L -0.29 -0.45 ' +
        'L 0 -0.45 L 0 0.12 L -0.07 0.12 L -0.07 0.25 C -0.07 0.38 -0.2 0.42 -0.45 0.42 ' +
        'L -0.95 0.42 L -0.95 0.55 L -0.6 0.55 L -0.6 0.72 L -0.75 0.72 L -0.45 0.72 ' +
        'L -0.6 0.72 L -0.6 0.55 L -0.45 0.55 C -0.1 0.55 0.07 0.48 0.07 0.25 L 0.07 0.12 ' +
        'L 0 0.12',
    ),
    evoque:
      'Un robinet, son filet d’eau et le verre qui se remplit : l’eau potable arrivée dans chaque maison.',
  },
  {
    id: 'premiere-vague-lisa-2037',
    salle: 'explorer',
    annee: 2037,
    titre: "La première vague entendue depuis l'espace",
    lieu: 'En orbite autour du Soleil, derrière la Terre',
    qui: 'Mission LISA',
    cartel:
      "Je me souviens de la première vague entendue depuis l'espace. Quatre satellites formaient un triangle de deux millions et demi de kilomètres de côté, ils ont frémi ensemble. Ce soir-là, des écoles du monde entier ont écouté le même son.",
    ancre: {
      reference:
        'Agence spatiale européenne, adoption de la mission LISA le 25 janvier 2024, lancement prévu en 2035',
      lien: 'https://www.esa.int/articles/about-us/directorates/science/lisa/capturing-the-ripples-of-spacetime-lisa-gets-go-ahead',
      consulteLe: '2026-12-03',
    },
    trait: plume(
      'M -0.95 0.1 C -0.85 0.35 -0.75 0.35 -0.68 0.1 C -0.6 -0.15 -0.5 -0.15 -0.42 0.1 ' +
        'C -0.36 0.28 -0.3 0.28 -0.25 0.1 C -0.2 -0.05 -0.16 -0.05 -0.12 0.1 C -0.09 0.2 -0.06 0.2 -0.03 0.1 ' +
        'L -0.6 -0.5 O -0.6 -0.5 0.08 0 360 L 0.6 -0.5 O 0.6 -0.5 0.08 180 540 L 0 0.6 ' +
        'O 0 0.6 0.08 270 630 L -0.6 -0.5',
    ),
    evoque:
      'Trois satellites tiennent un triangle de lumière, et une vague arrive jusqu’à eux : la première onde captée depuis l’espace.',
  },
  {
    id: 'grande-muraille-verte-2038',
    salle: 'habiter',
    annee: 2038,
    titre: 'La Grande Muraille verte se referme',
    lieu: 'Sahara et Sahel',
    qui: 'Union africaine, Grande Muraille verte du Sahara et du Sahel',
    cartel:
      'Je me souviens du jour où les plantations se sont rejointes entre deux villages du Sahel. Au bord du chemin, une cultivatrice a posé sa calebasse à l’ombre d’un arbre qui avait pris. Elle a pu faire la pause de midi près de son champ.',
    ancre: releve(
      'Wikipédia, « Great Green Wall (Africa) », initiative de l’Union africaine',
      'https://en.wikipedia.org/wiki/Great_Green_Wall_(Africa)',
    ),
    trait: plume(
      'M -0.95 -0.62 L -0.66 -0.22 C -0.776 -0.227 -0.846 -0.143 -0.844 -0.066 ' +
        'C -0.769 -0.051 -0.673 -0.105 -0.66 -0.22 C -0.647 -0.105 -0.551 -0.051 -0.476 -0.066 ' +
        'C -0.474 -0.143 -0.544 -0.227 -0.66 -0.22 L -0.66 -0.62 L -0.22 0 C -0.399 -0.011 -0.508 0.12 -0.505 0.239 ' +
        'C -0.388 0.263 -0.24 0.179 -0.22 0 C -0.2 0.179 -0.052 0.263 0.065 0.239 ' +
        'C 0.068 0.12 -0.041 -0.011 -0.22 0 L -0.22 -0.62 L 0.22 0 C 0.041 -0.011 -0.068 0.12 -0.065 0.239 ' +
        'C 0.052 0.263 0.2 0.179 0.22 0 C 0.24 0.179 0.388 0.263 0.505 0.239 C 0.508 0.12 0.399 -0.011 0.22 0 ' +
        'L 0.22 -0.62 L 0.66 -0.22 C 0.544 -0.227 0.474 -0.143 0.476 -0.066 C 0.551 -0.051 0.647 -0.105 0.66 -0.22 ' +
        'C 0.673 -0.105 0.769 -0.051 0.844 -0.066 C 0.846 -0.143 0.776 -0.227 0.66 -0.22 ' +
        'L 0.66 -0.62 L 0.95 -0.62',
    ),
    evoque:
      'Une rangée de jeunes pousses, plus hautes au milieu, à travers le sable : le mur vert qui se referme d’un bout à l’autre du Sahel.',
  },
  {
    id: 'premiere-fusion-iter-2041',
    salle: 'reparer',
    annee: 2041,
    titre: 'La première étincelle de fusion à ITER',
    lieu: 'Cadarache, France',
    qui: 'Organisation ITER, Pietro Barabaschi',
    cartel:
      'Je me souviens de la première fusion du deutérium et du tritium à ITER. Une technicienne a arrêté son geste le temps de voir le signal apparaître sur l’écran. Elle a inscrit l’heure dans son cahier, puis a repris son relevé.',
    ancre: releve(
      'Physics World, « ITER fusion reactor hit by massive decade-long delay and €5bn price hike »',
      'https://physicsworld.com/a/iter-fusion-reactor-hit-by-massive-decade-long-delay-and-e5bn-price-hike/',
    ),
    trait: plume(
      'M -0.9 -0.35 C -0.9 -0.65 0.9 -0.65 0.9 -0.35 C 0.9 -0.05 -0.9 -0.05 -0.9 -0.35 ' +
        'L -0.45 -0.35 C -0.45 -0.48 0.45 -0.48 0.45 -0.35 C 0.45 -0.22 -0.45 -0.22 -0.45 -0.35 ' +
        'Q -0.2 -0.28 0 -0.15 L 0 0.1 Q 0 0.45 0.32 0.45 Q 0 0.45 0 0.85 Q 0 0.45 -0.32 0.45 ' +
        'Q 0 0.45 0 0.1',
    ),
    evoque:
      'Un anneau vu de biais, et une étincelle qui jaillit en son centre : le premier plasma de fusion allumé à ITER.',
  },
  {
    id: 'generation-sans-cancer-du-col-2044',
    salle: 'soigner',
    annee: 2044,
    titre: 'Une génération sans cancer du col',
    lieu: 'Pays engagés dans la stratégie mondiale',
    qui: 'OMS et Assemblée mondiale des sports',
    cartel:
      'Je me souviens du jour où l’infirmière a dit que le cancer du col n’avait touché aucune femme de notre génération dans le village. Elle a retrouvé mon carnet de vaccination dans la pile des dossiers du dispensaire. En rentrant, j’ai pris rendez-vous pour mon dépistage.',
    ancre: releve(
      'OMS, « Cervical cancer elimination initiative », cibles 2030',
      'https://www.who.int/initiatives/cervical-cancer-elimination-initiative',
    ),
    trait: plume(
      'M -0.5 -0.9 C -0.2 -0.4 0.3 0.1 0.3 0.45 C 0.3 0.8 -0.3 0.8 -0.3 0.45 C -0.3 0.1 0.2 -0.4 0.5 -0.9 ' +
        'L 0.36 -0.82 L 0.3 -0.95',
    ),
    evoque:
      'Un ruban fait une boucle et croise ses deux bouts : le ruban de la lutte contre ce cancer, qu’on n’a plus eu besoin de porter.',
  },
  {
    id: 'visite-du-musee-2046',
    salle: 'cabinet',
    annee: 2046,
    titre: 'Le jour où ce musée a ouvert',
    lieu: 'Ici',
    qui: 'Vous',
    cartel:
      "Je me souviens d'avoir visité ce musée en 2045. Tout ce qui y était accroché avait fini par arriver, et plus personne n'y trouvait rien d'extraordinaire. C'est en revenant que j'ai compris qu'il restait à le faire.",
    trait: plume(
      'M -0.95 -0.85 L 0.95 -0.85 L 0.85 -0.7 L 0.66 -0.7 L 0.66 0.22 L 0.54 0.22 ' +
        'L 0.54 -0.7 L 0.26 -0.7 L 0.26 0.22 L 0.14 0.22 L 0.14 -0.7 L -0.14 -0.7 ' +
        'L -0.14 0.22 L -0.26 0.22 L -0.26 -0.7 L -0.54 -0.7 L -0.54 0.22 L -0.66 0.22 ' +
        'L -0.66 -0.7 L -0.85 -0.7 L -0.95 -0.85 L -0.85 -0.7 L -0.85 0.22 L 0.85 0.22 ' +
        'L 0.85 0.34 L 0 0.86 L -0.85 0.34 L -0.85 -0.7 L -0.95 -0.85',
    ),
    evoque:
      'Un fronton, des colonnes et des marches : le musée lui-même, le jour où il a ouvert ses portes.',
  },
];

/** Le catalogue, chaque souvenir avec son image quand il en a une (`./images.ts`). */
export const SOUVENIRS: readonly Souvenir[] = CATALOGUE.map((souvenir) => {
  const image = IMAGES[souvenir.id];
  return image ? { ...souvenir, image } : souvenir;
});
