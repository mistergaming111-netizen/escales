import { DEP, DEPS, FAR, REGIONS, type Dep } from '../data/france';
import { addIncome, close, settle } from './conquest';
import { L } from './i18n';
import { shuffle, todayKey } from './random';
import { addPacks } from './stamps';
import { addMiles, announce, read, recordResult, unlock, write } from './storage';

/** Département gagné : le jour, et les sujets encore à revoir pour l'or. */
export interface Won { d: string; miss: Topic[] }
export type Topic = 'spot' | 'code' | 'town';
export const TOPICS: Topic[] = ['spot', 'code', 'town'];
export const TOPIC: Record<Topic, string> = { spot: L('Le reconnaître', 'Recognise it'), code: L('Son numéro', 'Its number'), town: L('Sa préfecture', 'Its main town') };
export const won = (): Record<string, Won> => read('deps', {});
export const golden = (w?: Won) => !!w && !w.miss.length;
export const depRate = (w?: Won) => (w ? (golden(w) ? 0.4 : 0.2) : 0);
export const franceIncome = () => Object.values(won()).reduce((n, w) => n + depRate(w), 0);
addIncome(franceIncome);
/** Départements que l'on peut tenter : les voisins, et ceux d'outre-mer ou de Corse une fois assez avancé. */
export function reach(own = won()): Set<string> {
  const n = Object.keys(own).length;
  // Parti d'une île : le bateau mène à Marseille, l'avion à Paris.
  const isle = n > 0 && !DEPS.some((d) => own[d.code] && !FAR[d.code]);
  return new Set(DEPS.filter((d) => !own[d.code] && n > 0 && ((isle && ['13', '75'].includes(d.code)) || d.near.some((x) => own[x]) || (FAR[d.code] && n >= FAR[d.code]))).map((d) => d.code));
}
export const regionOf = (id: string) => DEPS.filter((d) => d.reg === id);
export const regionDone = (id: string, own = won()) => regionOf(id).every((d) => own[d.code]);
export const regions = (own = won()) => REGIONS.filter((r) => regionDone(r.id, own));
export function start(code: string) {
  settle();
  write('deps', { [code]: { d: todayKey(), miss: [...TOPICS] } });
}
const save = (code: string, w: Won) => (settle(), write('deps', { ...won(), [code]: w }));
const medals = () => {
  const l = Object.values(won());
  [10, 50, 101].forEach((k) => l.length >= k && unlock(`dep${k}`));
  if (l.filter(golden).length >= 101) unlock('depgold');
};
export function annex(code: string, miss: Topic[]) {
  const before = regions().length;
  save(code, { d: todayKey(), miss });
  const n = Object.keys(won()).length;
  recordResult({ mode: 'france', daily: false, won: true, points: 12 + (miss.length ? 0 : 8), mark: n });
  if (regions().length > before) {
    const r = REGIONS.find((x) => x.id === DEP[code].reg)!;
    addMiles(80);
    announce(r.name, L(`Région complète : +80 miles, et tu goûtes ${r.treat}.`, `Region complete: +80 miles, and a taste of ${r.treat}.`));
    unlock('reg1');
    if (regions().length === REGIONS.length) unlock('reg18');
  }
  if (n % 20 === 0) addPacks('plain', 1);
  medals();
}
export function lost(code: string) {
  close(`dep:${code}`);
  recordResult({ mode: 'france', daily: false, won: false, points: 0 });
}
export function relearn(code: string, t: Topic) {
  const w = won()[code];
  if (!w) return;
  save(code, { ...w, miss: w.miss.filter((x) => x !== t) });
  addMiles(6);
  medals();
}

export interface DepAsk { topic: Topic; code: string; ask: string; big?: string; options: { id: string; label: string }[]; answer: string; back: string }
/** Les autres départements, du plus proche au plus lointain. */
const around = (d: Dep) => DEPS.filter((x) => x !== d).sort((a, b) => Math.hypot(a.at[0] - d.at[0], a.at[1] - d.at[1]) - Math.hypot(b.at[0] - d.at[0], b.at[1] - d.at[1]));
export function depAsk(topic: Topic, code: string): DepAsk {
  const d = DEP[code];
  const three = shuffle(around(d).slice(0, 9)).slice(0, 3);
  const mix = (label: (x: Dep) => string) => shuffle([d, ...three]).map((x) => ({ id: x.code, label: label(x) }));
  if (topic === 'spot') return { topic, code, answer: code, ask: L('Quel est ce département ?', 'Which department is this?'), options: mix((x) => x.name), back: d.name };
  if (topic === 'town') return { topic, code, answer: code, big: d.name, ask: L('Quelle est sa préfecture ?', 'What is its main town?'), options: mix((x) => x.town), back: d.town };
  // Numéros proches : 38 se confond avec 37 ou 39, pas avec 974.
  const i = DEPS.indexOf(d);
  const near = shuffle(DEPS.filter((x, k) => x !== d && Math.abs(k - i) < 8)).slice(0, 3);
  return { topic, code, answer: code, big: d.name, ask: L('Quel est son numéro ?', 'What is its number?'), options: shuffle([d, ...near]).map((x) => ({ id: x.code, label: x.code })), back: d.code };
}
