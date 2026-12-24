import { FAMILIES, FEATURE, FEATURES, SEA_OF, type Family, type Feature } from '../data/nature';
import { close } from './conquest';
import { L, locale } from './i18n';
import { shuffle, todayKey } from './random';
import { addPacks } from './stamps';
import { addMiles, announce, read, recordResult, unlock, write } from './storage';
import { BY_ID, FAMOUS, project } from './world';

export const found = (): Record<string, string> => read('nature', {});
export const count = (k: Family) => FEATURES.filter((f) => f.kind === k && found()[f.id]).length;
export const total = (k: Family) => FEATURES.filter((f) => f.kind === k).length;

/* ---------- Tracés ---------- */
const line = (r: [number, number][], shut: boolean) => `${r.map(([x, y], i) => `${i ? 'L' : 'M'}${project(x, y).map((v) => v.toFixed(1)).join(' ')}`).join('')}${shut ? 'Z' : ''}`;
export const PATHS: Record<string, string> = Object.fromEntries(FEATURES.map((f) => [f.id, f.shape.map((r) => line(r, f.kind !== 'river')).join('')]));
/** Centre, et zoom qui cadre l'ensemble. */
export const PLACE: Record<string, { lon: number; lat: number; zoom: number }> = Object.fromEntries(FEATURES.map((f) => {
  // La mer de Béring est à cheval sur les deux bords de la carte : on cadre le plus grand morceau.
  const pts = f.id === 'behring' ? f.shape[0] : f.shape.flat();
  const [xs, ys] = [pts.map((p) => p[0]), pts.map((p) => p[1])];
  const [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return [f.id, { lon: (a + c) / 2, lat: (b + d) / 2, zoom: Math.min(9, Math.max(1.3, 62 / Math.max(6, c - a, (d - b) * 1.6))) }];
}));

/* ---------- Épreuve ---------- */
export interface NatAsk { ask: string; map?: boolean; big?: string; options: { id: string; label: string; flag?: boolean }[]; answer: string; back: string }
const big = (n: number) => Math.round(n).toLocaleString(locale());
const pickNames = (f: Feature, n = 3) => shuffle(FEATURES.filter((x) => x.kind === f.kind && x !== f)).slice(0, n);
export function trial(id: string): NatAsk[] {
  const f = FEATURE[id];
  const out: NatAsk[] = [];
  const what: Record<Family, string> = { river: L('Quel est ce fleuve ?', 'Which river is this?'), range: L('Quelles sont ces montagnes ?', 'Which mountains are these?'), desert: L('Quel est ce désert ?', 'Which desert is this?'), sea: L('Quelle est cette mer ?', 'Which sea is this?'), lake: L('Quel est ce lac ?', 'Which lake is this?') };
  out.push({ ask: what[f.kind], map: true, answer: f.id, back: f.name, options: shuffle([f, ...pickNames(f)]).map((x) => ({ id: x.id, label: x.name })) });
  if (f.kind === 'river') {
    // Deux mers d'un même océan se confondent trop : les fausses réponses viennent d'ailleurs.
    const seas = [...new Set(FEATURES.filter((x) => x.kind === 'river').map((x) => x.key!))].filter((k) => k !== f.key && (SEA_OF[k] !== SEA_OF[f.key!] || !/oc[eé]an/i.test(k + f.key!)));
    out.push({ ask: L('Où se jette-t-il ?', 'Where does it end?'), big: f.name, answer: f.key!, back: f.key!, options: shuffle([f.key!, ...shuffle(seas).slice(0, 3)]).map((k) => ({ id: k, label: k[0].toUpperCase() + k.slice(1) })) });
    out.push(sized(f, L('Quelle est sa longueur ?', 'How long is it?'), 'km'));
  } else if (f.kind === 'range') {
    out.push({ ask: L('Quel est son plus haut sommet ?', 'What is its highest peak?'), big: f.name, answer: f.id, back: f.key!, options: shuffle([f, ...pickNames(f)]).map((x) => ({ id: x.id, label: x.key![0].toUpperCase() + x.key!.slice(1) })) });
    out.push(sized(f, L('À quelle altitude culmine-t-elle ?', 'How high does it reach?'), 'm'));
  } else {
    const touch = f.kind === 'desert' ? L('Quel pays s’étend sur ce désert ?', 'Which country does this desert stretch into?') : L('Quel pays est sur ses rives ?', 'Which country is on its shores?');
    const right = shuffle(f.lands!)[0];
    const zone = new Set(f.lands!.map((x) => BY_ID[x].zone));
    const out3 = (n: number, skip: string[]) => shuffle(FAMOUS.filter((c) => !f.lands!.includes(c.id) && !f.maybe!.includes(c.id) && !skip.includes(c.id)).map((c) => ({ c, k: Number(zone.has(c.zone)) * 0.6 + Math.random() })).sort((a, b) => b.k - a.k).slice(0, n * 2)).slice(0, n).map((x) => x.c.id);
    const flags = (ids: string[]) => shuffle(ids).map((x) => ({ id: x, label: BY_ID[x].name, flag: true }));
    out.push({ ask: touch, big: f.name, answer: right, back: BY_ID[right].name, options: flags([right, ...out3(3, [])]) });
    if (f.lands!.length >= 4) {
      const [odd] = out3(1, []);
      out.push({ ask: f.kind === 'desert' ? L('Lequel de ces pays n’est pas concerné ?', 'Which of these countries has no part of it?') : L('Lequel de ces pays n’est pas sur ses rives ?', 'Which of these countries is not on its shores?'), big: f.name, answer: odd, back: BY_ID[odd].name, options: flags([odd, ...shuffle(f.lands!).slice(0, 3)]) });
    } else {
      const other = shuffle(f.lands!)[f.lands!.length > 1 ? 1 : 0];
      const mine = f.name;
      const foes = shuffle(FEATURES.filter((x) => x.kind === f.kind && x !== f && !x.lands!.includes(other) && !x.maybe!.includes(other))).slice(0, 3);
      const near = f.kind === 'desert' ? L('Lequel de ces déserts se trouve dans ce pays ?', 'Which of these deserts is in this country?') : f.kind === 'lake' ? L('Lequel de ces lacs borde ce pays ?', 'Which of these lakes borders this country?') : L('Laquelle de ces mers borde ce pays ?', 'Which of these seas borders this country?');
      out.push({ ask: near, big: BY_ID[other].name, answer: f.id, back: mine, options: shuffle([f, ...foes]).map((x) => ({ id: x.id, label: x.name })) });
    }
  }
  return out;
}
/** Trois valeurs fausses, assez loin de la vraie pour ne pas tenir du hasard. */
function sized(f: Feature, ask: string, unit: string): NatAsk {
  // Même précision que la vraie valeur : un chiffre trop rond trahirait les fausses.
  const step = f.size! % 100 === 0 ? 100 : f.size! % 10 === 0 ? 10 : 1;
  const round = (n: number) => Math.round(n / step) * step;
  const k = Math.floor(Math.random() * 4);
  const label = (n: number) => `${big(n)} ${unit}`;
  const cap = unit === 'm' ? 8849 : 6650;
  const list = [0, 1, 2, 3].map((i) => (i === k ? f.size! : round(f.size! * 1.42 ** (i - k)))).filter((n) => n <= cap * 1.02);
  while (list.length < 4) list.unshift(round(Math.min(...list) / 1.42));
  return { ask, big: f.name, answer: String(f.size), back: label(f.size!), options: list.map((n) => ({ id: String(n), label: label(n) })) };
}
export function reveal(id: string, points: number) {
  const f = FEATURE[id];
  if (found()[id]) return;
  write('nature', { ...found(), [id]: todayKey() });
  const n = Object.keys(found()).length;
  recordResult({ mode: 'nature', daily: false, won: true, points, mark: n });
  [10, 50, 91].forEach((k) => n >= (k === 91 ? FEATURES.length : k) && unlock(`nat${k}`));
  if (count(f.kind) === total(f.kind)) {
    const fam = FAMILIES.find((x) => x.id === f.kind)!;
    addMiles(200);
    addPacks('fine', 1);
    announce(L(`${fam.name} : tout est trouvé`, `${fam.name}: all found`), L('+200 miles et une pochette de collection.', '+200 miles and a collector’s packet.'));
  }
}
export function hidden(id: string) {
  close(`nat:${id}`);
  recordResult({ mode: 'nature', daily: false, won: false, points: 0 });
}
