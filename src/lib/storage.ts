import { useEffect, useState } from 'react';
import { L } from './i18n';
import { isArchive, playKey, todayKey, yesterdayKey, hashString, mulberry32, shuffle } from './random';
import { COUNTRIES, ZONES, BY_ID, type Zone } from './world';

export type ModeKey = 'outline' | 'compass' | 'pieces' | 'borders' | 'identity' | 'finger' | 'pin' | 'flags' | 'capitals' | 'odd' | 'sort' | 'higher' | 'tour' | 'duel';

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
const quiz: ModeKey[] = ['flags', 'capitals', 'odd', 'sort'];
const maps: ModeKey[] = ['finger', 'pin', 'tour', 'borders', 'compass'];
const TASKS: Task[] = [
  { id: 'win3', text: L('Gagne 3 parties', 'Win 3 games'), goal: 3, pay: 90, test: (r) => (r.won ? 1 : 0) },
  { id: 'visa4', text: L('Fais tamponner 4 nouveaux visas', 'Collect 4 new visas'), goal: 4, pay: 110, test: (r) => (r.found ?? []).filter((c) => !visas()[c]).length },
  { id: 'map2', text: L('Joue 2 parties sur la carte', 'Play 2 games on the map'), goal: 2, pay: 80, test: (r) => (maps.includes(r.mode) ? 1 : 0) },
  { id: 'quiz2', text: L('Joue 2 quiz', 'Play 2 quizzes'), goal: 2, pay: 70, test: (r) => (quiz.includes(r.mode) ? 1 : 0) },
  { id: 'pts250', text: L('Gagne 250 points', 'Earn 250 points'), goal: 250, pay: 100, test: (r) => r.points },
  { id: 'day3', text: L('Termine 3 défis du jour', 'Finish 3 daily challenges'), goal: 3, pay: 100, test: (r) => (r.daily ? 1 : 0) },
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
  f('spin', L('Tête qui tourne', 'Dizzy'), L('Faire tourner le globe comme une toupie.', 'Spin the globe like a top.'), true),
  f('zero', L('Null Island', 'Null Island'), L('Planter une épingle tout près du point 0°, 0°.', 'Drop a pin right by the point 0°, 0°.'), true),
];
const toast = new Set<(x: Feat) => void>();
export const onFeat = (fn: (x: Feat) => void) => (toast.add(fn), () => void toast.delete(fn));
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
export const DAILY: ModeKey[] = ['outline', 'compass', 'pieces', 'borders', 'identity', 'finger', 'pin', 'flags', 'capitals', 'odd', 'sort'];
export function recordResult(r: ResultInput) {
  const day = todayKey();
  const s = read(`tasks:${day}`, { got: [0, 0, 0], paid: [false, false, false] });
  todayTasks().forEach((t, i) => (s.got[i] += t.test(r)));
  write(`tasks:${day}`, s);
  write(`played:${day}`, [...new Set([...read<string[]>(`played:${day}`, []), r.mode])]);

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
}
export const zoneCount = (z: Zone) => {
  const v = visas();
  const l = COUNTRIES.filter((c) => c.zone === z);
  return [l.filter((c) => v[c.id]).length, l.length] as const;
};
