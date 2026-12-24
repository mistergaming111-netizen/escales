import { useEffect, useState } from 'react';
import { L } from './i18n';
import { isArchive, playKey, todayKey, yesterdayKey, hashString, mulberry32, shuffle } from './random';
import { COUNTRIES, ZONES, BY_ID, type Zone } from './world';

export type ModeKey = 'outline' | 'compass' | 'pieces' | 'borders' | 'identity' | 'finger' | 'pin' | 'flags' | 'capitals' | 'odd' | 'sort' | 'higher' | 'tour' | 'duel' | 'conquest' | 'boss' | 'trek' | 'friend' | 'airline' | 'france' | 'nature' | 'taste' | 'hello' | 'beast' | 'feast' | 'ghost';

/* ---------- Lecture et écriture ---------- */
const subs = new Set<() => void>();
export const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(`es:${k}`);
    return v === null ? d : ((JSON.parse(v) as T) ?? d);
  } catch {
    return d;
  }
};
export function write(k: string, v: unknown) {
  localStorage.setItem(`es:${k}`, JSON.stringify(v));
  subs.forEach((f) => f());
}
/** Redessine le composant à chaque écriture. `every` ajoute un rappel régulier, en ms. */
export function useStore(every = 0) {
  const [, tick] = useState(0);
  useEffect(() => {
    const f = () => tick((n) => n + 1);
    subs.add(f);
    const id = every ? window.setInterval(f, every) : 0;
    return () => {
      subs.delete(f);
      window.clearInterval(id);
    };
  }, [every]);
}

/* ---------- Statistiques ---------- */
export interface ModeStat {
  played: number;
  won: number;
  streak: number;
  max: number;
  last: string;
  best: number;
}
const EMPTY: ModeStat = { played: 0, won: 0, streak: 0, max: 0, last: '', best: 0 };
export const modeStats = (): Partial<Record<ModeKey, ModeStat>> => read('modes', {});
export const statOf = (m: ModeKey): ModeStat => ({ ...EMPTY, ...modeStats()[m] });
export const score = () => read('score', 0);
export const miles = () => read('miles', 0);
export const addMiles = (n: number) => write('miles', miles() + Math.round(n));
export function spend(n: number): boolean {
  if (miles() < n) return false;
  write('miles', miles() - n);
  return true;
}
/** Visas obtenus : code du pays → date. */
export const visas = (): Record<string, string> => read('visas', {});
export const RANKS = [L('Flâneur', 'Stroller'), L('Randonneur', 'Hiker'), L('Voyageur', 'Traveller'), L('Navigateur', 'Navigator'), L('Cartographe', 'Mapmaker'), L('Explorateur', 'Explorer'), L('Globe-trotteur', 'Globetrotter'), L('Légende des ports', 'Legend of the ports')];
const STEPS = [0, 300, 900, 2000, 4000, 7500, 13000, 22000];
export function rank() {
  const s = score();
  const i = STEPS.filter((x) => s >= x).length - 1;
  return { i, name: RANKS[i], from: STEPS[i], to: STEPS[i + 1] ?? null, score: s };
}

/* ---------- Série de jours ---------- */
export interface Days {
  last: string;
  n: number;
  best: number;
  /** Jokers en réserve : chacun rattrape un jour manqué. */
  jokers: number;
  saved: string[];
  /** Cadeaux gagnés et pas encore ouverts (3, 7 ou 30). */
  gifts: number[];
}
export const MAX_JOKERS = 2;
const serial = (k: string) => Date.UTC(Number(k.slice(0, 4)), Number(k.slice(5, 7)) - 1, Number(k.slice(8))) / 86_400_000;
const shift = (k: string, d: number) => new Date((serial(k) + d) * 86_400_000).toISOString().slice(0, 10);
export const playedOn = (k: string) => read<string[]>(`played:${k}`, []).length > 0;
export function days(): Days {
  const d = read<Days | null>('days', null);
  if (d) return d;
  // Première lecture : les jours déjà joués comptent.
  const today = todayKey();
  const last = playedOn(today) ? today : shift(today, -1);
  let n = 0;
  while (playedOn(shift(last, -n))) n++;
  return { last: n ? last : '', n, best: n, jokers: 1, saved: [], gifts: [] };
}
/** Longueur de la série en cours, zéro si elle est perdue. */
export function streak(): number {
  const d = days();
  return d.last && serial(todayKey()) - serial(d.last) <= 1 + d.jokers ? d.n : 0;
}
function touchDay() {
  const today = todayKey();
  const d = days();
  if (d.last === today && read('days', null)) return;
  const away = d.last ? serial(today) - serial(d.last) : 99;
  if (away > 0) {
    const missed = away - 1;
    if (missed > 0 && missed <= d.jokers) {
      d.jokers -= missed;
      for (let i = 1; i <= missed; i++) d.saved = [...d.saved, shift(d.last, i)].slice(-40);
    } else if (missed > 0) d.n = 0;
    d.n++;
    const step = ((d.n - 1) % 30) + 1;
    if ([3, 7, 30].includes(step)) d.gifts = [...d.gifts, step];
    if (d.n % 7 === 0) d.jokers = Math.min(MAX_JOKERS, d.jokers + 1);
  }
  d.last = today;
  d.best = Math.max(d.best, d.n);
  write('days', d);
  if (d.n >= 7) unlock('day7');
  if (d.n >= 30) unlock('day30');
}

/* ---------- Défis du jour ---------- */
export const loadDaily = <T,>(m: ModeKey): T | null => read<T | null>(`day:${m}:${playKey()}`, null);
export const saveDaily = (m: ModeKey, s: unknown) => write(`day:${m}:${playKey()}`, s);
export const dailyDone = (m: ModeKey, date = todayKey()): boolean => !!read<{ done?: boolean } | null>(`day:${m}:${date}`, null)?.done;

/* ---------- Ordres de mission : trois par jour ---------- */
export interface Task {
  id: string;
  text: string;
  goal: number;
  pay: number;
  test: (r: ResultInput) => number;
}
const quiz: ModeKey[] = ['flags', 'capitals', 'odd', 'sort', 'taste', 'hello', 'beast', 'feast'];
const maps: ModeKey[] = ['finger', 'pin', 'tour', 'borders', 'compass', 'conquest', 'france', 'nature'];
const TASKS: Task[] = [
  { id: 'win3', text: L('Gagne 3 parties', 'Win 3 games'), goal: 3, pay: 90, test: (r) => (r.won ? 1 : 0) },
  { id: 'visa4', text: L('Fais tamponner 4 nouveaux visas', 'Collect 4 new visas'), goal: 4, pay: 110, test: (r) => (r.found ?? []).filter((c) => !visas()[c]).length },
  { id: 'map2', text: L('Joue 2 parties sur la carte', 'Play 2 games on the map'), goal: 2, pay: 80, test: (r) => (maps.includes(r.mode) ? 1 : 0) },
  { id: 'quiz2', text: L('Joue 2 quiz', 'Play 2 quizzes'), goal: 2, pay: 70, test: (r) => (quiz.includes(r.mode) ? 1 : 0) },
  { id: 'pts250', text: L('Gagne 250 points', 'Earn 250 points'), goal: 250, pay: 100, test: (r) => r.points },
  { id: 'day3', text: L('Termine 3 défis du jour', 'Finish 3 daily challenges'), goal: 3, pay: 100, test: (r) => (r.daily ? 1 : 0) },
  { id: 'land2', text: L('Conquiers 2 pays', 'Conquer 2 countries'), goal: 2, pay: 90, test: (r) => (r.mode === 'conquest' && r.won ? 1 : 0) },
  { id: 'trek', text: L('Pars en expédition', 'Go on an expedition'), goal: 1, pay: 80, test: (r) => (r.mode === 'trek' ? 1 : 0) },
  { id: 'nat1', text: L('Découvre un fleuve, une montagne, un désert, une mer ou un lac', 'Discover a river, mountain range, desert, sea or lake'), goal: 1, pay: 80, test: (r) => (r.mode === 'nature' && r.won ? 1 : 0) },
  { id: 'dep3', text: L('Gagne 3 départements', 'Win 3 French departments'), goal: 3, pay: 100, test: (r) => (r.mode === 'france' && r.won ? 1 : 0) },
  { id: 'race', text: L('Termine une course au fantôme', 'Finish a ghost race'), goal: 1, pay: 80, test: (r) => (r.mode === 'ghost' ? 1 : 0) },
  { id: 'four', text: L('Joue à 4 jeux différents', 'Play 4 different games'), goal: 4, pay: 110, test: (r) => (read<string[]>(`played:${todayKey()}`, []).includes(r.mode) ? 0 : 1) },
];
export function todayTasks() {
  const list = shuffle(TASKS, mulberry32(hashString(`escales-missions-${todayKey()}`))).slice(0, 3);
  const s = read<{ got: number[]; paid: boolean[] }>(`tasks:${todayKey()}`, { got: [0, 0, 0], paid: [false, false, false] });
  return list.map((t, i) => ({ ...t, got: Math.min(t.goal, s.got[i]), paid: s.paid[i] }));
}
export function payTask(i: number): number {
  const t = todayTasks()[i];
  if (t.paid || t.got < t.goal) return 0;
  const s = read(`tasks:${todayKey()}`, { got: [0, 0, 0], paid: [false, false, false] });
  s.paid[i] = true;
  write(`tasks:${todayKey()}`, s);
  addMiles(t.pay);
  return t.pay;
}

/* ---------- Courrier du jour ---------- */
export const MAIL = [40, 55, 70, 90, 110, 135, 200];
export function mail() {
  const s = read('mail', { day: '', n: 0 });
  const on = s.day === yesterdayKey() || s.day === todayKey();
  return { open: s.day === todayKey(), n: on ? s.n : 0 };
}
export function openMail(): number {
  const m = mail();
  if (m.open) return 0;
  const n = (m.n % 7) + 1;
  write('mail', { day: todayKey(), n });
  addMiles(MAIL[n - 1]);
  if (n === 7) unlock('mail7');
  return MAIL[n - 1];
}

/* ---------- Vols ---------- */
export const PLANES = [
  { id: 'paper', name: L('Avion en papier', 'Paper plane'), price: 0, speed: 1, pay: 1 },
  { id: 'biplane', name: L('Biplan', 'Biplane'), price: 400, speed: 1.4, pay: 1.15 },
  { id: 'seaplane', name: L('Hydravion', 'Seaplane'), price: 1100, speed: 1.9, pay: 1.3 },
  { id: 'jet', name: L('Long-courrier', 'Airliner'), price: 2600, speed: 2.8, pay: 1.5 },
];
export interface Flight {
  from: string;
  to: string;
  out: number;
  back: number;
  pay: number;
}
export const base = () => read('base', 'FRA');
export const flight = () => read<Flight | null>('flight', null);
export const cards = () => read<string[]>('cards', []);
export const planes = () => read<string[]>('planes', ['paper']);
export const bestPlane = () => [...PLANES].reverse().find((p) => planes().includes(p.id))!;
/** Durée et prime d'un vol : dix minutes au plus court, huit heures au bout du monde. */
export function quote(km: number) {
  const p = bestPlane();
  const min = Math.max(10, Math.round((km / 19000) * 480));
  return { ms: (min / p.speed) * 60_000, pay: Math.round((25 + min * 0.75) * p.pay) };
}
export function land(): { pay: number; card: boolean } | null {
  const f = flight();
  if (!f || f.back > Date.now()) return null;
  const card = !cards().includes(f.to);
  if (card) write('cards', [...cards(), f.to]);
  write('base', f.to);
  write('flight', null);
  write('flown', read('flown', 0) + 1);
  addMiles(f.pay + (card ? 20 : 0));
  unlock('fly1');
  if (cards().length >= 10) unlock('cards10');
  if (cards().length >= 30) unlock('cards30');
  return { pay: f.pay + (card ? 20 : 0), card };
}
/** Du neuf au comptoir : courrier, vol arrivé ou mission à encaisser. */
export const deskNews = () => (mail().open ? 0 : 1) + (flight() && flight()!.back <= Date.now() ? 1 : 0) + todayTasks().filter((t) => !t.paid && t.got >= t.goal).length;

/* ---------- Succès ---------- */
export interface Feat {
  /** Simple annonce : ce n'est pas un succès. */
  note?: boolean;
  id: string;
  name: string;
  text: string;
  secret?: boolean;
}
const f = (id: string, name: string, text: string, secret?: boolean): Feat => ({ id, name, text, secret });
export const FEATS: Feat[] = [
  f('first', L('Premier départ', 'First departure'), L('Gagner une partie.', 'Win a game.')),
  f('ten', L('Dix escales', 'Ten stops'), L('Gagner 10 parties.', 'Win 10 games.')),
  f('fifty', L('Pied marin', 'Sea legs'), L('Gagner 50 parties.', 'Win 50 games.')),
  f('two', L('Coup d’œil', 'Sharp eye'), L('Trouver un pays au premier essai.', 'Find a country on the first guess.')),
  f('v10', L('Passeport ouvert', 'Open passport'), L('Obtenir 10 visas.', 'Collect 10 visas.')),
  f('v50', L('Passeport bien rempli', 'Well-filled passport'), L('Obtenir 50 visas.', 'Collect 50 visas.')),
  f('v100', L('Demi-tour du monde', 'Halfway round'), L('Obtenir 100 visas.', 'Collect 100 visas.')),
  f('v197', L('Plus une page libre', 'Not a blank page left'), L('Obtenir les 197 visas.', 'Collect all 197 visas.')),
  ...ZONES.map((z) => f(`z-${z.id}`, z.name, L(`Obtenir tous les visas : ${z.name}.`, `Collect every visa: ${z.name}.`))),
  f('micro', L('Loupe de philatéliste', 'Stamp collector’s loupe'), L('Trouver un pays de moins de 500 km².', 'Find a country smaller than 500 km².')),
  f('flags10', L('Porte-drapeau', 'Flag bearer'), L('Faire 10 sur 10 au quiz des drapeaux.', 'Score 10 out of 10 in the flag quiz.')),
  f('caps10', L('Premier de la classe', 'Top of the class'), L('Faire 10 sur 10 aux capitales.', 'Score 10 out of 10 in capitals.')),
  f('pin', L('En plein dans le mille', 'Bullseye'), L('Planter une épingle à moins de 50 km.', 'Drop a pin less than 50 km away.')),
  f('finger10', L('Doigt sûr', 'Steady finger'), L('Montrer les 10 pays sans erreur.', 'Point at all 10 countries without a mistake.')),
  f('route', L('Au plus court', 'Shortest way'), L('Relier deux pays sans aucun détour.', 'Link two countries with no detour.')),
  f('higher10', L('Sens des proportions', 'Sense of scale'), L('Enchaîner 10 bonnes réponses à Plus ou moins.', 'Get 10 in a row in Higher or lower.')),
  f('higher20', L('Recensement mental', 'Mental census'), L('Enchaîner 20 bonnes réponses à Plus ou moins.', 'Get 20 in a row in Higher or lower.')),
  f('tour50', L('Cinquante d’affilée', 'Fifty on the go'), L('Nommer 50 pays dans un Tour du monde.', 'Name 50 countries in one World tour.')),
  f('tour100', L('La moitié du globe', 'Half the globe'), L('Nommer 100 pays dans un Tour du monde.', 'Name 100 countries in one World tour.')),
  f('tour197', L('Le monde entier', 'The whole world'), L('Nommer les 197 pays dans un Tour du monde.', 'Name all 197 countries in one World tour.')),
  f('all12', L('Journée complète', 'Full day'), L('Terminer tous les défis d’une même journée.', 'Finish every challenge in one day.')),
  f('st3', L('Habitude prise', 'A habit forms'), L('Gagner un même défi 3 jours de suite.', 'Win the same challenge 3 days in a row.')),
  f('st7', L('Une semaine à bord', 'A week aboard'), L('Gagner un même défi 7 jours de suite.', 'Win the same challenge 7 days in a row.')),
  f('fly1', L('Bien arrivé', 'Safe landing'), L('Terminer un premier vol.', 'Complete a first flight.')),
  f('cards10', L('Porte sur le frigo', 'Fridge door'), L('Recevoir 10 cartes postales.', 'Receive 10 postcards.')),
  f('cards30', L('Boîte à chaussures', 'Shoebox'), L('Recevoir 30 cartes postales.', 'Receive 30 postcards.')),
  f('jet', L('Classe affaires', 'Business class'), L('Acheter le long-courrier.', 'Buy the airliner.')),
  f('shop1', L('Boutique hors taxes', 'Duty free'), L('Faire un premier achat.', 'Make a first purchase.')),
  f('mail7', L('Fidèle au guichet', 'Counter regular'), L('Ouvrir le courrier 7 jours de suite.', 'Open the mail 7 days in a row.')),
  f('music', L('Musique d’ambiance', 'Mood music'), L('Lancer la musique.', 'Start the music.')),
  f('backup', L('Double du passeport', 'Passport copy'), L('Enregistrer une sauvegarde.', 'Save a backup.')),
  f('duel', L('À deux, c’est mieux', 'Better together'), L('Finir un duel.', 'Finish a duel.')),
  f('land10', L('Premières terres', 'First lands'), L('Conquérir 10 pays.', 'Conquer 10 countries.')),
  f('land50', L('Carte de visite', 'Calling card'), L('Conquérir 50 pays.', 'Conquer 50 countries.')),
  f('land100', L('Terres connues', 'Known lands'), L('Conquérir 100 pays.', 'Conquer 100 countries.')),
  f('land197', L('Plus de brouillard', 'No fog left'), L('Conquérir les 197 pays.', 'Conquer all 197 countries.')),
  f('gold1', L('Ruée vers l’or', 'Gold rush'), L('Amener un pays au niveau or.', 'Take a country to gold level.')),
  f('gold25', L('Réserve d’or', 'Gold reserve'), L('Amener 25 pays au niveau or.', 'Take 25 countries to gold level.')),
  f('gold197', L('L’âge d’or', 'The golden age'), L('Amener le monde entier au niveau or.', 'Take the whole world to gold level.')),
  f('shine1', L('Tout est allumé', 'All lit up'), L('Trouver toutes les villes d’un pays.', 'Find every city in a country.')),
  f('shine20', L('Vu de l’espace', 'Seen from space'), L('Trouver toutes les villes de 20 pays.', 'Find every city in 20 countries.')),
  f('monu1', L('Première pierre', 'First stone'), L('Achever un monument.', 'Complete a monument.')),
  f('monu20', L('Bâtisseur du monde', 'World builder'), L('Achever les 20 monuments.', 'Complete all 20 monuments.')),
  f('seal1', L('Sceau brisé', 'Broken seal'), L('Briser le sceau d’un continent.', 'Break a continent’s seal.')),
  f('seal6', L('Les six sceaux', 'The six seals'), L('Briser les six sceaux.', 'Break all six seals.')),
  f('trek10', L('Camp de base', 'Base camp'), L('Atteindre l’étape 10 en expédition.', 'Reach stop 10 on an expedition.')),
  f('trek25', L('Au bout de la piste', 'End of the trail'), L('Atteindre l’étape 25 en expédition.', 'Reach stop 25 on an expedition.')),
  f('album36', L('Philatéliste', 'Stamp collector'), L('Réunir 36 timbres différents.', 'Collect 36 different stamps.')),
  f('album72', L('Album complet', 'Full album'), L('Réunir les 72 timbres.', 'Collect all 72 stamps.')),
  f('day7', L('Flamme du voyageur', 'Traveller’s flame'), L('Jouer 7 jours de suite.', 'Play 7 days in a row.')),
  f('day30', L('Un mois en route', 'A month on the road'), L('Jouer 30 jours de suite.', 'Play 30 days in a row.')),
  f('friend', L('Carte de vœux', 'Greetings card'), L('Finir un défi envoyé par lien.', 'Finish a challenge sent by link.')),
  f('air1', L('Vol inaugural', 'Maiden flight'), L('Ouvrir une ligne aérienne.', 'Open an air route.')),
  f('air8', L('Trafic dense', 'Busy skies'), L('Avoir 8 lignes ouvertes.', 'Have 8 open routes.')),
  f('air6', L('Alliance mondiale', 'Global alliance'), L('Desservir les six continents.', 'Serve all six continents.')),
  f('airgiant', L('Trois étages', 'Triple decker'), L('Acheter un géant des airs.', 'Buy a giant of the skies.')),
  f('parcel20', L('Remis en main propre', 'Signed for'), L('Attraper 20 colis express en vol.', 'Catch 20 express parcels in flight.')),
  f('dep10', L('Route nationale', 'Country roads'), L('Gagner 10 départements.', 'Win 10 French departments.')),
  f('dep50', L('La France des clochers', 'Church towers'), L('Gagner 50 départements.', 'Win 50 French departments.')),
  f('dep101', L('Tour de France', 'Tour de France'), L('Gagner les 101 départements.', 'Win all 101 French departments.')),
  f('depgold', L('Plaque d’immatriculation', 'Number plate'), L('Mettre les 101 départements en or.', 'Take all 101 departments to gold.')),
  f('reg1', L('Spécialité locale', 'Local speciality'), L('Compléter une région de France.', 'Complete a French region.')),
  f('reg18', L('Banquet républicain', 'Grand banquet'), L('Compléter les 18 régions.', 'Complete all 18 regions.')),
  f('nat10', L('Carnet de terrain', 'Field notebook'), L('Découvrir 10 lieux naturels.', 'Discover 10 natural features.')),
  f('nat50', L('Géographe', 'Geographer'), L('Découvrir 50 lieux naturels.', 'Discover 50 natural features.')),
  f('nat91', L('De la source à la mer', 'From source to sea'), L('Découvrir tous les lieux naturels.', 'Discover every natural feature.')),
  f('taste10', L('Fin palais', 'Fine palate'), L('Faire 10 sur 10 à table.', 'Score 10 out of 10 at the table.')),
  f('hello10', L('Polyglotte', 'Polyglot'), L('Faire 10 sur 10 aux bonjours.', 'Score 10 out of 10 in greetings.')),
  f('beast10', L('Naturaliste', 'Naturalist'), L('Faire 10 sur 10 aux animaux.', 'Score 10 out of 10 in animals.')),
  f('feast10', L('De toutes les fêtes', 'Life of the party'), L('Faire 10 sur 10 aux fêtes.', 'Score 10 out of 10 in festivals.')),
  f('notes', L('Carnet plein', 'Full notebook'), L('Remplir le carnet : tous les plats, bonjours, animaux et fêtes.', 'Fill the notebook: every dish, greeting, animal and festival.')),
  f('ghost', L('Plus vite que mon ombre', 'Faster than my shadow'), L('Battre son propre fantôme.', 'Beat your own ghost.')),
  f('combo5', L('Vent dans le dos', 'Tailwind'), L('Gagner 5 parties d’affilée.', 'Win 5 games in a row.')),
  f('combo15', L('Rien ne m’arrête', 'Unstoppable'), L('Gagner 15 parties d’affilée.', 'Win 15 games in a row.')),
  f('compass', L('Le bon cap', 'True north'), L('Tomber sur le gros lot de la rose des vents.', 'Hit the jackpot on the compass rose.')),
  f('season', L('Voyage de saison', 'Seasonal traveller'), L('Ouvrir tous les cadeaux d’une escale de saison.', 'Open every gift of a seasonal stopover.')),
  f('spin', L('Tête qui tourne', 'Dizzy'), L('Faire tourner le globe comme une toupie.', 'Spin the globe like a top.'), true),
  f('zero', L('Null Island', 'Null Island'), L('Planter une épingle tout près du point 0°, 0°.', 'Drop a pin right by the point 0°, 0°.'), true),
];
const toast = new Set<(x: Feat) => void>();
export const onFeat = (fn: (x: Feat) => void) => (toast.add(fn), () => void toast.delete(fn));
/** Annonce brève en bas de l'écran. */
export const announce = (name: string, text: string) => toast.forEach((fn) => fn({ id: `${name}${text}`, name, text, note: true }));
export const feats = (): string[] => read('feats', []);
export function unlock(id: string) {
  const x = FEATS.find((q) => q.id === id);
  if (!x || feats().includes(id)) return;
  write('feats', [...feats(), id]);
  addMiles(40);
  toast.forEach((fn) => fn(x));
}

/* ---------- Fin de partie ---------- */
export interface ResultInput {
  mode: ModeKey;
  daily: boolean;
  won: boolean;
  points: number;
  /** Pays trouvés pendant la partie : chacun vaut un visa. */
  found?: string[];
  /** Mesure propre au jeu (essais, série, nombre de pays). */
  mark?: number;
}
export const DAILY: ModeKey[] = ['outline', 'compass', 'pieces', 'borders', 'identity', 'finger', 'pin', 'flags', 'capitals', 'odd', 'sort', 'taste', 'hello', 'beast', 'feast'];
const after = new Set<(r: ResultInput) => void>();
/** Appelé après chaque partie enregistrée. */
export const onResult = (fn: (r: ResultInput) => void) => void after.add(fn);
export function recordResult(r: ResultInput) {
  const day = todayKey();
  const s = read(`tasks:${day}`, { got: [0, 0, 0], paid: [false, false, false] });
  todayTasks().forEach((t, i) => (s.got[i] += t.test(r)));
  write(`tasks:${day}`, s);
  write(`played:${day}`, [...new Set([...read<string[]>(`played:${day}`, []), r.mode])]);
  touchDay();

  const all = modeStats();
  const m = statOf(r.mode);
  m.played++;
  if (r.won) m.won++;
  m.best = Math.max(m.best, r.mark ?? 0);
  if (r.daily && !isArchive()) {
    m.streak = r.won ? (m.last === yesterdayKey() ? m.streak + 1 : 1) : 0;
    if (r.won) m.last = day;
    m.max = Math.max(m.max, m.streak);
  }
  write('modes', { ...all, [r.mode]: m });
  write('score', score() + r.points);
  addMiles(r.points);

  const v = visas();
  const fresh = (r.found ?? []).filter((c) => !v[c]);
  if (fresh.length) write('visas', { ...v, ...Object.fromEntries(fresh.map((c) => [c, day])) });

  const wins = Object.values(modeStats()).reduce((a, b) => a + (b?.won ?? 0), 0);
  const have = visas();
  const n = Object.keys(have).length;
  if (r.won) unlock('first');
  if (wins >= 10) unlock('ten');
  if (wins >= 50) unlock('fifty');
  [10, 50, 100, 197].forEach((k) => n >= k && unlock(`v${k}`));
  if ((r.found ?? []).some((c) => BY_ID[c].area < 500)) unlock('micro');
  ZONES.forEach((z) => COUNTRIES.filter((c) => c.zone === z.id).every((c) => have[c.id]) && unlock(`z-${z.id}`));
  if (m.streak >= 3) unlock('st3');
  if (m.streak >= 7) unlock('st7');
  if (DAILY.every((k) => dailyDone(k) || (k === r.mode && r.daily))) unlock('all12');
  after.forEach((fn) => fn(r));
}
export const zoneCount = (z: Zone) => {
  const v = visas();
  const l = COUNTRIES.filter((c) => c.zone === z);
  return [l.filter((c) => v[c.id]).length, l.length] as const;
};
