import { L } from '../lib/i18n';

export interface Monument {
  /** Pays : chaque pays a un seul monument au plus. */
  id: string;
  name: string;
  place: string;
  at: [number, number];
  note: string;
}
const m = (id: string, at: [number, number], name: string, place: string, note: string): Monument => ({ id, at, name, place, note });
export const MONUMENTS: Monument[] = [
  m('FRA', [48.86, 2.29], L('Tour Eiffel', 'Eiffel Tower'), 'Paris', L('Elle devait être démontée vingt ans après l’Exposition de 1889. La radio l’a sauvée.', 'It was due to come down twenty years after the 1889 Fair. Radio saved it.')),
  m('ITA', [41.89, 12.49], L('Colisée', 'Colosseum'), 'Rome', L('Ses 80 entrées permettaient de vider les gradins en quelques minutes.', 'Its 80 entrances let the stands empty within minutes.')),
  m('GRC', [37.97, 23.73], L('Parthénon', 'Parthenon'), L('Athènes', 'Athens'), L('Ses colonnes penchent un peu vers l’intérieur pour paraître droites.', 'Its columns lean slightly inwards so that they look straight.')),
  m('GBR', [51.5, -0.12], 'Big Ben', L('Londres', 'London'), L('Big Ben est le nom de la cloche. La tour s’appelle Elizabeth Tower.', 'Big Ben is the bell. The tower is called Elizabeth Tower.')),
  m('DEU', [52.52, 13.38], L('Porte de Brandebourg', 'Brandenburg Gate'), 'Berlin', L('Napoléon emporta son quadrige à Paris en 1806. Il revint en 1814.', 'Napoleon took its chariot to Paris in 1806. It came back in 1814.')),
  m('NLD', [51.88, 4.64], L('Moulins de Kinderdijk', 'Kinderdijk windmills'), 'Kinderdijk', L('Dix-neuf moulins, bâtis pour pomper l’eau hors des terres basses.', 'Nineteen mills, built to pump water off the low land.')),
  m('RUS', [55.75, 37.62], L('Saint-Basile', 'St Basil’s'), L('Moscou', 'Moscow'), L('Ses coupoles n’ont reçu leurs couleurs vives qu’à partir du 17e siècle.', 'Its domes only got their bright colours from the 17th century on.')),
  m('EGY', [29.98, 31.13], L('Pyramides de Gizeh', 'Pyramids of Giza'), L('Gizeh', 'Giza'), L('La plus grande est restée le plus haut bâtiment du monde pendant plus de 3 800 ans.', 'The largest was the world’s tallest building for more than 3,800 years.')),
  m('MLI', [13.91, -4.56], L('Grande mosquée de Djenné', 'Great Mosque of Djenné'), 'Djenné', L('Toute la ville la recouvre d’un nouvel enduit de terre chaque année.', 'The whole town gives it a fresh coat of mud every year.')),
  m('MDG', [-20.25, 44.42], L('Allée des baobabs', 'Avenue of the Baobabs'), 'Morondava', L('Ces baobabs géants ne poussent qu’à Madagascar.', 'These giant baobabs grow only in Madagascar.')),
  m('IND', [27.17, 78.04], 'Taj Mahal', 'Agra', L('Le marbre change de teinte entre l’aube et le soir.', 'The marble changes shade between dawn and dusk.')),
  m('CHN', [40.43, 116.57], L('Grande Muraille', 'Great Wall'), 'Mutianyu', L('On ne la voit pas à l’œil nu depuis la Lune, malgré la légende.', 'You can’t see it from the Moon with the naked eye, whatever the legend says.')),
  m('JPN', [34.3, 132.32], L('Torii d’Itsukushima', 'Itsukushima torii'), 'Miyajima', L('À marée haute, la porte semble flotter. Elle tient par son seul poids.', 'At high tide the gate seems to float. Only its own weight holds it down.')),
  m('KHM', [13.41, 103.87], 'Angkor Vat', 'Siem Reap', L('Le temple figure sur le drapeau du Cambodge.', 'The temple appears on Cambodia’s flag.')),
  m('JOR', [30.32, 35.45], L('Trésor de Pétra', 'Treasury at Petra'), L('Pétra', 'Petra'), L('La façade est taillée d’un seul bloc dans la falaise.', 'The façade is carved straight out of the cliff.')),
  m('USA', [40.69, -74.04], L('Statue de la Liberté', 'Statue of Liberty'), 'New York', L('Elle traversa l’Atlantique en 350 morceaux, dans plus de 200 caisses.', 'She crossed the Atlantic in 350 pieces, packed in over 200 crates.')),
  m('MEX', [20.68, -88.57], 'Chichén Itzá', L('Yucatan', 'Yucatán'), L('Avec la plate-forme du sommet, les marches sont au nombre de 365.', 'Counting the top platform, there are 365 steps.')),
  m('BRA', [-22.95, -43.21], L('Christ Rédempteur', 'Christ the Redeemer'), 'Rio de Janeiro', L('La foudre le frappe plusieurs fois par an.', 'Lightning strikes it several times a year.')),
  m('CHL', [-27.13, -109.28], L('Moaï de l’île de Pâques', 'Moai of Easter Island'), 'Rapa Nui', L('Les têtes ont un corps, souvent enfoui jusqu’aux épaules.', 'The heads have bodies, often buried up to the shoulders.')),
  m('AUS', [-33.86, 151.21], L('Opéra de Sydney', 'Sydney Opera House'), 'Sydney', L('Prévu en quatre ans, le chantier en a duré quatorze.', 'Planned for four years, it took fourteen to build.')),
];
export const MONUMENT_OF = Object.fromEntries(MONUMENTS.map((x) => [x.id, x])) as Record<string, Monument | undefined>;
export const PIECES = 6;
