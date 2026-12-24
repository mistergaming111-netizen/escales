import { MONUMENT_OF, MONUMENTS, PIECES } from '../data/monuments';
import { L } from './i18n';
import { todayKey } from './random';
import { addMiles, announce, onResult, read, recordResult, spend, unlock, write } from './storage';
import { addPacks } from './stamps';
import { BY_ID, citiesOf, COUNTRIES, LANDLOCKED, links, ZONES, type Zone } from './world';

/* ---------- Pays conquis ---------- */
export type Subject = 'flag' | 'cap' | 'shape' | 'near';
export interface Land {
  /** Jour de la conquête. */
  d: string;
  /** Examens réussis. */
  s: Subject[];
  /** Villes trouvées. */
  c: string[];
  /** Niveaux du port et de l'aéroport. */
  p: number;
  a: number;
}
export const lands = (): Record<string, Land> => read('lands', {});
export const SUBJECTS: Subject[] = ['flag', 'cap', 'shape', 'near'];
export const MEDALS = [L('Terre conquise', 'Conquered'), L('Bronze', 'Bronze'), L('Argent', 'Silver'), L('Or', 'Gold')];
export const levelOf = (l?: Land) => (l ? Math.max(0, l.s.length - 1) : 0);
export const shines = (id: string, l?: Land) => {
  const n = citiesOf(id).length;
  return !!l && n > 0 && l.c.length >= n;
};
/** Pays inconnus que l'on peut atteindre depuis ses terres. */
export function frontier(own = lands()): Set<string> {
  return new Set(Object.keys(own).flatMap(links).filter((id) => !own[id]));
}
const save = (id: string, l: Land) => {
  settle();
  write('lands', { ...lands(), [id]: l });
};

/* ---------- Miles des pays ---------- */
const BASE = [0.5, 1, 1.5, 2.5];
export const PORT = [100, 250, 600];
export const AIRPORT = [200, 500, 1200];
/** Miles par heure rapportés par un pays. */
export function rate(id: string, l = lands()[id]): number {
  if (!l) return 0;
  return (BASE[levelOf(l)] + l.p + l.a * 2 + (shines(id, l) ? 1 : 0) + (built(id) ? 3 : 0)) * (seals().afr ? 1.25 : 1);
}
/** Autres sources de miles : lignes aériennes, départements. */
const extra: (() => number)[] = [];
export const addIncome = (f: () => number) => void extra.push(f);
export const landIncome = () => Object.entries(lands()).reduce((a, [id, l]) => a + rate(id, l), 0);
export const income = () => landIncome() + extra.reduce((a, f) => a + f(), 0);
export const hold = () => (seals().sam ? 24 : 12);
const chest = () => read('earn', { t: Date.now(), bank: 0 });
/** Miles en réserve. La réserve se remplit pendant douze heures, puis attend. */
export function reserve(): number {
  const e = chest();
  const per = income();
  return Math.min(Math.max(e.bank, per * hold()), e.bank + (per * Math.max(0, Date.now() - e.t)) / 3_600_000);
}
/** Met de côté ce qui est déjà gagné, avant tout changement de rythme. */
export function settle() {
  write('earn', { t: Date.now(), bank: reserve() });
}
export function collect(): number {
  const n = Math.floor(reserve());
  if (n < 1) return 0;
  write('earn', { t: Date.now(), bank: reserve() - n });
  addMiles(n);
  return n;
}
export const coastal = (id: string) => !LANDLOCKED.has(id);
export const price = (kind: 'p' | 'a', level: number) => Math.round((kind === 'p' ? PORT : AIRPORT)[level] * (seals().nam ? 0.75 : 1));
export function upgrade(id: string, kind: 'p' | 'a'): boolean {
  const l = lands()[id];
  if (!l || l[kind] >= 3 || !spend(price(kind, l[kind]))) return false;
  save(id, { ...l, [kind]: l[kind] + 1 });
  return true;
}

/* ---------- Attente après un échec ---------- */
export const shut = (key: string) => Math.max(0, (read<Record<string, number>>('shut', {})[key] ?? 0) - Date.now());
export function close(key: string) {
  const now = Date.now();
  const old = Object.entries(read<Record<string, number>>('shut', {})).filter(([, t]) => t > now);
  write('shut', { ...Object.fromEntries(old), [key]: now + (seals().oce ? 2 : 5) * 60_000 });
}

/* ---------- Conquête ---------- */
const NEED = 2;
export const enough = (good: number) => good >= NEED;
export function begin(id: string) {
  settle();
  write('lands', { [id]: { d: todayKey(), s: [], c: [], p: 0, a: 0 } });
}
export function conquer(id: string, s: Subject[]) {
  save(id, { d: todayKey(), s, c: [], p: 0, a: 0 });
  recordResult({ mode: 'conquest', daily: false, won: true, points: 15, found: [id], mark: Object.keys(lands()).length });
  const n = Object.keys(lands()).length;
  [10, 50, 100, 197].forEach((k) => n >= k && unlock(`land${k}`));
  if (n % 10 === 0) {
    addPacks('plain', 1);
    announce(L(`${n} pays conquis`, `${n} countries conquered`), L('Une pochette de timbres t’attend dans l’album.', 'A stamp packet is waiting in your album.'));
  }
}
export function repelled(id: string) {
  close(id);
  recordResult({ mode: 'conquest', daily: false, won: false, points: 0 });
}
/** Examen réussi : le pays monte de niveau. */
export function pass(id: string, s: Subject) {
  const l = lands()[id];
  if (!l || l.s.includes(s)) return;
  save(id, { ...l, s: [...l.s, s] });
  addMiles(12);
  if (l.s.length + 1 === SUBJECTS.length) {
    addMiles(60);
    const gold = Object.values(lands()).filter((x) => levelOf(x) === 3).length;
    [1, 25, 197].forEach((k) => gold >= k && unlock(`gold${k}`));
  }
}
export function light(id: string, city: string) {
  const l = lands()[id];
  if (!l || l.c.includes(city)) return;
  save(id, { ...l, c: [...l.c, city] });
  addMiles(8);
  if (shines(id, lands()[id])) {
    addMiles(40);
    if (MONUMENT_OF[id]) addPiece(id);
    const n = Object.entries(lands()).filter(([k, x]) => shines(k, x)).length;
    [1, 20].forEach((k) => n >= k && unlock(`shine${k}`));
  }
}

/* ---------- Sceaux des continents ---------- */
export const seals = (): Partial<Record<Zone, string>> => read('seals', {});
const total = (z: Zone) => COUNTRIES.filter((c) => c.zone === z).length;
export const sealNeeds = (z: Zone) => Math.ceil(total(z) * 0.4);
export const conquered = (z: Zone, own = lands()) => Object.keys(own).filter((id) => BY_ID[id]?.zone === z).length;
export const zoneTotal = total;
export const BONUS: Record<Zone, string> = {
  eur: L('Les pochettes de timbres coûtent 20 % de moins.', 'Stamp packets cost 20% less.'),
  afr: L('Tous tes pays rapportent 25 % de miles en plus.', 'All your countries earn 25% more miles.'),
  asi: L('Une vie de plus au départ des expéditions.', 'One extra life at the start of each expedition.'),
  nam: L('Ports et aéroports coûtent 25 % de moins.', 'Ports and airports cost 25% less.'),
  sam: L('La réserve se remplit pendant 24 heures au lieu de 12.', 'The reserve keeps filling for 24 hours instead of 12.'),
  oce: L('Après un échec, l’attente passe de 5 à 2 minutes.', 'After a failed attempt, the wait drops from 5 to 2 minutes.'),
};
export function breakSeal(z: Zone) {
  if (seals()[z]) return;
  settle();
  write('seals', { ...seals(), [z]: todayKey() });
  addMiles(300);
  addPacks('fine', 1);
  unlock('seal1');
  if (ZONES.every((x) => seals()[x.id])) unlock('seal6');
}

/* ---------- Monuments ---------- */
export const pieces = (): Record<string, number[]> => read('monu', {});
export const built = (id: string) => (pieces()[id]?.length ?? 0) >= PIECES;
/** Chantier en cours : celui choisi, sinon le premier possible. */
export function site(): string | null {
  const own = lands();
  const open = MONUMENTS.filter((m) => own[m.id] && !built(m.id)).map((m) => m.id);
  const want = read<string | null>('site', null);
  return want && open.includes(want) ? want : (open[0] ?? null);
}
export function addPiece(id: string) {
  const have = pieces()[id] ?? [];
  if (have.length >= PIECES || !lands()[id]) return;
  const left = Array.from({ length: PIECES }, (_, i) => i).filter((i) => !have.includes(i));
  settle();
  write('monu', { ...pieces(), [id]: [...have, left[Math.floor(Math.random() * left.length)]] });
  const m = MONUMENT_OF[id]!;
  if (built(id)) {
    addMiles(150);
    announce(L(`${m.name} : terminé`, `${m.name}: finished`), L('+150 miles, et le monument se pose sur ta carte.', '+150 miles, and the monument appears on your map.'));
    unlock('monu1');
    if (MONUMENTS.every((x) => built(x.id))) unlock('monu20');
  } else announce(m.name, L(`Morceau ${have.length + 1} sur ${PIECES}.`, `Piece ${have.length + 1} of ${PIECES}.`));
}
// Chaque partie gagnée apporte un morceau au chantier en cours.
onResult((r) => {
  const id = r.won && r.mode !== 'conquest' ? site() : null;
  if (id) addPiece(id);
});
