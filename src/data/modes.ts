import { L } from '../lib/i18n';
import type { ModeKey } from '../lib/storage';

export interface Mode {
  key: ModeKey;
  route: string;
  name: string;
  text: string;
  group: 'quest' | 'guess' | 'map' | 'quiz' | 'culture' | 'fun';
  daily: boolean;
  help: string[];
  /** Couleur du fond de l'illustration : numéro dans la palette de la carte. */
  tint: number;
}
const m = (key: ModeKey, route: string, group: Mode['group'], tint: number, name: string, text: string, help: string[], daily = true): Mode => ({ key, route, group, tint, name, text, help, daily });
export const MODES: Mode[] = [
  m('conquest', 'conquete', 'quest', 2, L('Conquête', 'Conquest'), L('Le monde est dans le brouillard. Découvre-le pays par pays.', 'The world is in fog. Uncover it country by country.'), [
    L('Touche un pays marqué d’un point d’interrogation : reconnais-le, trouve son drapeau et sa capitale. Deux bonnes réponses sur trois et il est à toi.', 'Tap a country with a question mark: recognise it, find its flag and its capital. Two right answers out of three and it’s yours.'),
    L('Chaque pays conquis ouvre la route vers ses voisins, par la terre ou par la mer.', 'Every country you conquer opens the way to its neighbours, by land or by sea.'),
    L('Quatre examens font monter un pays : bronze, argent, puis or. Ses villes s’allument quand tu les places sur la carte.', 'Four exams take a country up: bronze, silver, then gold. Its cities light up when you place them on the map.'),
    L('Tes pays rapportent des miles jour et nuit. La réserve se remplit pendant douze heures : pense à récolter.', 'Your countries earn miles day and night. The reserve fills for twelve hours, so remember to collect.')], false),
  m('airline', 'compagnie', 'quest', 0, L('Compagnie aérienne', 'Airline'), L('Achète des avions, relie tes pays, encaisse les miles.', 'Buy planes, link your countries, collect the miles.'), [
    L('Une ligne relie deux pays conquis. Plus elle est longue, plus elle rapporte, dans la limite du rayon d’action de l’avion.', 'A route links two countries you have conquered. The longer it is, the more it earns, within the plane’s range.'),
    L('Chaque niveau d’aéroport, à acheter dans la conquête, ajoute 10 % aux lignes du pays.', 'Every airport level, bought in the conquest, adds 10% to that country’s routes.'),
    L('Les miles rejoignent la même réserve que tes pays : pense à récolter.', 'The miles go to the same reserve as your countries’, so remember to collect.'),
    L('De temps en temps, un avion transporte un colis express : attrape-le sur la carte.', 'Now and then a plane carries an express parcel: catch it on the map.')], false),
  m('france', 'france', 'quest', 4, L('La France en détail', 'France up close'), L('101 départements à gagner, de voisin en voisin.', '101 departments to win, neighbour by neighbour.'), [
    L('Trois questions par département : le reconnaître, son numéro, sa préfecture. Deux bonnes réponses suffisent.', 'Three questions per department: recognise it, its number, its main town. Two right answers are enough.'),
    L('Les trois réussies, il passe en or et rapporte le double de miles.', 'Get all three and it turns gold, earning double the miles.'),
    L('La Corse et l’outre-mer s’ouvrent quand tu as gagné assez de départements.', 'Corsica and the overseas departments open once you’ve won enough departments.'),
    L('Une région complète te fait goûter sa spécialité et rapporte 80 miles.', 'A complete region lets you taste its speciality and earns 80 miles.')], false),
  m('nature', 'fleuves-et-sommets', 'quest', 3, L('Fleuves et sommets', 'Rivers and peaks'), L('91 fleuves, montagnes, déserts, mers et lacs à découvrir.', '91 rivers, ranges, deserts, seas and lakes to discover.'), [
    L('Les lieux en pointillés n’ont pas encore de nom. Touche-les pour partir les explorer.', 'Dashed places have no name yet. Tap one to go and explore it.'),
    L('Trois questions, deux bonnes réponses, et le lieu prend ses couleurs et son nom sur la carte.', 'Three questions, two right answers, and the place gets its colours and its name on the map.'),
    L('Tes découvertes peuvent aussi s’afficher sur la carte de la conquête.', 'Your discoveries can also be shown on the conquest map.')], false),
  m('trek', 'expedition', 'quest', 0, L('Expédition', 'Expedition'), L('Choisis ta route, garde tes vies, va le plus loin possible.', 'Pick your road, keep your lives, go as far as you can.'), [
    L('À chaque étape, trois pays et trois questions différentes. Les triangles indiquent la difficulté.', 'At each stop, three countries and three different questions. The triangles show how hard they are.'),
    L('Une mauvaise réponse coûte une vie, mais le voyage continue tant qu’il t’en reste.', 'A wrong answer costs a life, but the journey goes on while you have any left.'),
    L('La boussole retire deux mauvaises réponses. La longue-vue change la question. Un bivouac t’attend toutes les cinq étapes.', 'The compass removes two wrong answers. The spyglass swaps the question. There’s a camp every five stops.'),
    L('Le chronomètre arrive à la onzième étape.', 'The timer starts at stop eleven.')], false),
  m('boss', 'sceaux', 'quest', 1, L('Les six sceaux', 'The six seals'), L('Une grande épreuve par continent, trois vies.', 'One big trial per continent, three lives.'), [
    L('Conquiers 40 % d’un continent pour pouvoir attaquer son sceau.', 'Conquer 40% of a continent to be able to challenge its seal.'),
    L('Douze bonnes réponses brisent la cire. À la troisième erreur, elle se referme.', 'Twelve right answers break the wax. At the third mistake it closes up again.'),
    L('Les questions deviennent plus dures et le temps plus court.', 'Questions get harder and time gets shorter.'),
    L('Chaque sceau brisé donne un avantage permanent.', 'Every broken seal gives you a permanent advantage.')], false),
  m('ghost', 'fantome', 'quest', 2, L('Course au fantôme', 'Ghost race'), L('Bats ton propre record, qui vole à côté de toi.', 'Beat your own record as it flies beside you.'), [
    L('Douze bonnes réponses pour atterrir, le plus vite possible.', 'Twelve right answers to land, as fast as you can.'),
    L('L’avion gris rejoue ton meilleur vol, réponse par réponse.', 'The grey plane replays your best flight, answer by answer.'),
    L('Une erreur coûte deux secondes.', 'A mistake costs two seconds.')], false),
  m('friend', 'defi', 'quest', 4, L('Défi entre amis', 'Friend challenge'), L('Envoie un lien : dix questions, les mêmes pour vous deux.', 'Send a link: ten questions, the same for both of you.'), [
    L('Joue tes dix questions, puis envoie le lien. Ton ami joue les mêmes et vos résultats se comparent.', 'Play your ten questions, then send the link. Your friend plays the same ones and your results are compared.'),
    L('À score égal, le plus rapide gagne. Le temps de lecture des corrections ne compte pas.', 'If scores are level, the faster one wins. Time spent reading corrections doesn’t count.'),
    L('Aucun compte, aucun serveur : le lien contient les questions et le score.', 'No account, no server: the link holds the questions and the score.')], false),
  m('outline', 'contours', 'guess', 1, L('Contours', 'Outlines'), L('Un pays, sans son nom ni ses voisins.', 'One country, no name, no neighbours.'), [
    L('Trouve le pays à partir de sa forme, en 6 essais.', 'Find the country from its shape, in 6 guesses.'), L('Chaque erreur t’indique la distance et la direction à suivre.', 'Each miss gives you the distance and direction to follow.'), L('Le continent apparaît après trois erreurs, la capitale après cinq.', 'The continent appears after three misses, the capital after five.')]),
  m('compass', 'chaud-froid', 'guess', 4, L('Chaud ou froid', 'Hot or cold'), L('Le globe rougit quand tu approches.', 'The globe turns red as you get closer.'), [
    L('Propose des pays : plus la couleur est chaude, plus tu es près du pays mystère.', 'Guess countries: the warmer the colour, the closer you are to the mystery country.'), L('La distance se mesure de frontière à frontière. Deux voisins sont à 0 km.', 'Distance is measured border to border. Two neighbours are 0 km apart.'), L('Tu as 15 essais.', 'You have 15 guesses.')]),
  m('pieces', 'drapeau-cache', 'guess', 0, L('Drapeau caché', 'Hidden flag'), L('Douze cases, et le drapeau dessous.', 'Twelve tiles, and the flag beneath.'), [
    L('Trouve le pays à partir d’un morceau de son drapeau.', 'Find the country from a piece of its flag.'), L('Chaque erreur découvre deux cases de plus.', 'Each miss uncovers two more tiles.')]),
  m('identity', 'fiche', 'guess', 3, L('Fiche anonyme', 'Nameless file'), L('Des chiffres et des langues, un seul pays.', 'Figures and languages, one country.'), [
    L('Trouve le pays à partir de sa fiche.', 'Find the country from its file.'), L('Une ligne de plus se dévoile à chaque erreur.', 'One more line is revealed with each miss.')]),
  m('borders', 'passe-frontieres', 'map', 2, L('Passe-frontières', 'Border hopper'), L('Va d’un pays à l’autre, de voisin en voisin.', 'Get from one country to another, neighbour by neighbour.'), [
    L('Relie les deux pays en nommant ceux qu’il faut traverser. L’ordre n’a pas d’importance.', 'Link the two countries by naming the ones you must cross. Order doesn’t matter.'), L('En vert : le pays est sur un des plus courts chemins. En orange : c’est un détour.', 'Green: the country is on one of the shortest routes. Orange: it’s a detour.')]),
  m('finger', 'doigt-sur-la-carte', 'map', 1, L('Le doigt sur la carte', 'Finger on the map'), L('On te donne un nom, tu montres le pays.', 'You get a name, you point at the country.'), [
    L('Dix pays à montrer, un seul essai pour chacun.', 'Ten countries to point at, one try each.'), L('Zoome avec la molette, deux doigts ou les boutons. Les disques signalent les tout petits pays.', 'Zoom with the wheel, two fingers or the buttons. Discs mark the tiniest countries.')]),
  m('pin', 'epingle', 'map', 0, L('L’épingle', 'The pin'), L('Plante-la au plus près de la capitale.', 'Drop it as close to the capital as you can.'), [
    L('Cinq capitales à situer sur une carte muette.', 'Five capitals to place on a blank map.'), L('Plus l’épingle est proche, plus tu marques de points.', 'The closer the pin, the more points you score.')]),
  m('flags', 'drapeaux', 'quiz', 2, L('Drapeaux', 'Flags'), L('Dix drapeaux, dix pays.', 'Ten flags, ten countries.'), [L('Associe chaque drapeau à son pays, ou l’inverse. Les touches 1 à 4 fonctionnent aussi.', 'Match each flag to its country, or the other way round. Keys 1 to 4 also work.')]),
  m('capitals', 'capitales', 'quiz', 4, L('Capitales', 'Capitals'), L('Celles qu’on croit savoir, et les autres.', 'The ones you think you know, and the rest.'), [L('Dix questions, dans les deux sens : du pays à la capitale, et de la capitale au pays.', 'Ten questions, both ways: country to capital, and capital to country.')]),
  m('odd', 'intrus', 'quiz', 3, L('L’intrus', 'Odd one out'), L('Trois pays ont un point commun, pas le quatrième.', 'Three countries share something, the fourth doesn’t.'), [L('Langue, monnaie, voisin, accès à la mer ou continent : cherche ce qui réunit les trois autres.', 'Language, currency, neighbour, sea access or continent: find what links the other three.')]),
  m('sort', 'dans-l-ordre', 'quiz', 0, L('Dans l’ordre', 'In order'), L('Cinq pays à ranger, trois essais.', 'Five countries to sort, three tries.'), [L('Fais glisser les pays ou utilise les flèches, puis valide.', 'Drag the countries or use the arrows, then check.'), L('Les pays bien placés sont signalés à chaque essai.', 'Correctly placed countries are marked on each try.')]),
  m('taste', 'a-table', 'culture', 1, L('À table', 'At the table'), L('Dix plats, et le pays où les goûter.', 'Ten dishes, and the country to taste them in.'), [L('Associe chaque plat à son pays, ou l’inverse. Les plats partagés par plusieurs pays ne sont jamais comptés faux.', 'Match each dish to its country, or the other way round. Dishes shared by several countries are never held against you.'), L('Chaque bonne réponse s’écrit dans ton carnet.', 'Every right answer is written in your notebook.')]),
  m('hello', 'bonjour', 'culture', 0, L('Bonjour le monde', 'Hello world'), L('On te salue : devine où tu es.', 'Someone greets you: guess where you are.'), [L('Dix bonjours, dans dix langues.', 'Ten greetings in ten languages.'), L('Chaque bonne réponse s’écrit dans ton carnet.', 'Every right answer is written in your notebook.')]),
  m('beast', 'menagerie', 'culture', 2, L('La ménagerie', 'The menagerie'), L('Dix animaux et leur pays emblème.', 'Ten animals and the countries they stand for.'), [L('Associe chaque animal au pays qui en a fait un symbole, ou au seul endroit où il vit.', 'Match each animal to the country that made it a symbol, or the only place it lives.'), L('Chaque bonne réponse s’écrit dans ton carnet.', 'Every right answer is written in your notebook.')]),
  m('feast', 'jours-de-fete', 'culture', 3, L('Jours de fête', 'Festival days'), L('Dix fêtes, dix pays en liesse.', 'Ten festivals, ten countries celebrating.'), [L('Associe chaque fête à son pays, ou l’inverse.', 'Match each festival to its country, or the other way round.'), L('Chaque bonne réponse s’écrit dans ton carnet.', 'Every right answer is written in your notebook.')]),
  m('higher', 'plus-ou-moins', 'fun', 1, L('Plus ou moins', 'Higher or lower'), L('Plus peuplé ? Plus grand ? Une erreur et c’est fini.', 'More people? More land? One mistake and it’s over.'), [L('Dis si le second pays dépasse le premier. La série s’arrête à la première erreur.', 'Say whether the second country beats the first. The streak ends at the first mistake.')], false),
  m('tour', 'tour-du-monde', 'fun', 2, L('Tour du monde', 'World tour'), L('Nomme tous les pays que tu peux avant la fin du temps.', 'Name every country you can before time runs out.'), [L('Écris les noms à la suite : un pays reconnu se colorie tout seul, sans appuyer sur Entrée.', 'Type names one after another: a recognised country colours itself in, no need to press Enter.'), L('Choisis le monde entier ou un seul continent.', 'Choose the whole world or a single continent.')], false),
  m('duel', 'duel', 'fun', 4, L('Duel de drapeaux', 'Flag duel'), L('Deux joueurs, un écran, le premier à sept.', 'Two players, one screen, first to seven.'), [L('Le même drapeau pour les deux. Le premier qui touche le bon pays marque.', 'The same flag for both. The first to tap the right country scores.'), L('Une erreur te bloque jusqu’au drapeau suivant. Au clavier : 1 à 4 à gauche, 7 à 0 à droite.', 'A mistake locks you out until the next flag. On a keyboard: 1 to 4 on the left, 7 to 0 on the right.')], false),
];
export const MODE_BY_ROUTE = Object.fromEntries(MODES.map((x) => [x.route, x])) as Record<string, Mode>;
export const GROUPS = [
  { id: 'quest', name: L('L’aventure', 'The adventure') },
  { id: 'guess', name: L('Trouver le pays', 'Find the country') },
  { id: 'map', name: L('Sur la carte', 'On the map') },
  { id: 'quiz', name: L('Quiz', 'Quizzes') },
  { id: 'culture', name: L('Goûts et cultures', 'Tastes and cultures') },
  { id: 'fun', name: L('Pour le plaisir', 'Just for fun') },
] as const;
