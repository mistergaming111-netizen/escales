import { addIncome, lands, settle } from './conquest';
import { L } from './i18n';
import { addMiles, onResult, read, spend, unlock, write } from './storage';
import { BY_ID, distance, project } from './world';

/* ---------- Compagnie aérienne ---------- */
export interface Craft { id: string; name: string; price: number; range: number; seats: number; pay: number; speed: number; size: number }
export const CRAFTS: Craft[] = [
  { id: 'prop', name: L('Avion à hélices', 'Turboprop'), price: 300, range: 1800, seats: 50, pay: 3, speed: 1, size: 0.75 },
  { id: 'hopper', name: L('Court-courrier', 'Short-haul jet'), price: 1100, range: 4500, seats: 150, pay: 9, speed: 1.5, size: 0.9 },
  { id: 'wide', name: L('Gros-porteur', 'Wide-body'), price: 3000, range: 9500, seats: 300, pay: 20, speed: 1.75, size: 1.1 },
  { id: 'giant', name: L('Géant des airs', 'Giant of the skies'), price: 7500, range: 20100, seats: 500, pay: 42, speed: 1.9, size: 1.3 },
];
export const CRAFT: Record<string, Craft> = Object.fromEntries(CRAFTS.map((c) => [c.id, c]));
export interface Plane { u: number; k: string; line?: [string, string]; /** Ouverture de la ligne. */ t: number }
export interface Company { name: string; color: string; fleet: Plane[] }
export const LIVERIES = ['#d63020', '#ffc93c', '#2f7fd1', '#3da35d', '#8b4fc4', '#f2799b', '#f2914a', '#ffffff'];
const NONE: Company = { name: '', color: LIVERIES[0], fleet: [] };
export const company = () => read<Company>('air', NONE);
const save = (c: Company) => (settle(), write('air', c));
export const rename = (name: string) => write('air', { ...company(), name: name.replace(/\s+/g, ' ').slice(0, 24) });
export const paint = (color: string) => write('air', { ...company(), color });

/** Places au hangar : deux d'office, puis une tous les six pays conquis. */
export const slots = () => Math.min(20, 2 + Math.floor(Object.keys(lands()).length / 6));
export const km = (a: string, b: string) => distance(BY_ID[a].cap, BY_ID[b].cap);
/** Miles par heure d'une ligne : le modèle, la distance parcourue et les aéroports. */
export function lineRate(k: string, a: string, b: string): number {
  const c = CRAFT[k];
  const own = lands();
  const port = (own[a]?.a ?? 0) + (own[b]?.a ?? 0);
  return Math.round(c.pay * (0.35 + 0.65 * Math.min(1, km(a, b) / c.range)) * (1 + port * 0.1) * 10) / 10;
}
export const airIncome = () => company().fleet.reduce((n, p) => n + (p.line ? lineRate(p.k, ...p.line) : 0), 0);
addIncome(airIncome);
const same = (x: [string, string] | undefined, a: string, b: string) => !!x && ((x[0] === a && x[1] === b) || (x[0] === b && x[1] === a));
export const taken = (a: string, b: string) => company().fleet.some((p) => same(p.line, a, b));
/** Escales possibles depuis un pays, les plus rentables d'abord. */
export const targets = (k: string, a: string) => Object.keys(lands()).filter((b) => b !== a && km(a, b) <= CRAFT[k].range && !taken(a, b)).map((b) => ({ b, km: km(a, b), pay: lineRate(k, a, b) })).sort((x, y) => y.pay - x.pay);
/** Meilleures lignes encore libres pour un avion. */
export function advice(k: string, n = 4) {
  const own = Object.keys(lands());
  const out: { a: string; b: string; km: number; pay: number }[] = [];
  own.forEach((a, i) => own.slice(i + 1).forEach((b) => { const d = km(a, b); if (d <= CRAFT[k].range && !taken(a, b)) out.push({ a, b, km: d, pay: lineRate(k, a, b) }); }));
  return out.sort((x, y) => y.pay - x.pay).slice(0, n);
}
export function buyPlane(k: string): boolean {
  const c = company();
  if (c.fleet.length >= slots() || !spend(CRAFT[k].price)) return false;
  save({ ...c, fleet: [...c.fleet, { u: Math.max(0, ...c.fleet.map((p) => p.u)) + 1, k, t: 0 }] });
  if (k === 'giant') unlock('airgiant');
  return true;
}
/** Reprise à 60 % du prix. */
export const resale = (k: string) => Math.round(CRAFT[k].price * 0.6);
export function sellPlane(u: number) {
  const c = company();
  const p = c.fleet.find((x) => x.u === u);
  if (!p) return;
  save({ ...c, fleet: c.fleet.filter((x) => x.u !== u) });
  addMiles(resale(p.k));
}
export function openLine(u: number, a: string, b: string): boolean {
  const c = company();
  const p = c.fleet.find((x) => x.u === u);
  if (!p || a === b || taken(a, b) || !lands()[a] || !lands()[b] || km(a, b) > CRAFT[p.k].range) return false;
  save({ ...c, fleet: c.fleet.map((x) => (x.u === u ? { ...x, line: [a, b], t: Date.now() } : x)) });
  const lines = company().fleet.filter((x) => x.line);
  unlock('air1');
  if (lines.length >= 8) unlock('air8');
  if (new Set(lines.flatMap((x) => x.line!.map((id) => BY_ID[id].zone))).size === 6) unlock('air6');
  return true;
}
export function closeLine(u: number) {
  const c = company();
  save({ ...c, fleet: c.fleet.map((x) => (x.u === u ? { u: x.u, k: x.k, t: 0 } : x)) });
}

/* ---------- Vols sur la carte ---------- */
const RAD = Math.PI / 180;
const arcs = new Map<string, [number, number][]>();
/** Route la plus courte entre deux capitales, en 48 points de carte. */
export function arc(a: string, b: string): [number, number][] {
  const key = `${a}${b}`;
  const old = arcs.get(key);
  if (old) return old;
  const v = ([lat, lon]: [number, number]) => [Math.cos(lat * RAD) * Math.cos(lon * RAD), Math.cos(lat * RAD) * Math.sin(lon * RAD), Math.sin(lat * RAD)];
  const [p, q] = [v(BY_ID[a].cap), v(BY_ID[b].cap)];
  const w = Math.acos(Math.max(-1, Math.min(1, p[0] * q[0] + p[1] * q[1] + p[2] * q[2]))) || 1e-6;
  const out = Array.from({ length: 49 }, (_, i): [number, number] => {
    const t = i / 48;
    const [m, n] = [Math.sin((1 - t) * w) / Math.sin(w), Math.sin(t * w) / Math.sin(w)];
    const [x, y, z] = [0, 1, 2].map((j) => m * p[j] + n * q[j]);
    return project(Math.atan2(y, x) / RAD, Math.asin(Math.max(-1, Math.min(1, z))) / RAD);
  });
  arcs.set(key, out);
  return out;
}
/** Tracé de la route, coupé là où elle passe d'un bord de la carte à l'autre. */
export const arcPath = (a: string, b: string) => arc(a, b).map(([x, y], i, l) => `${!i || Math.abs(x - l[i - 1][0]) > 400 ? 'M' : 'L'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
/** Position et cap d'un avion à un instant donné. Il fait l'aller-retour sans fin. */
export function where(p: Plane, now: number): { x: number; y: number; r: number } {
  const [a, b] = p.line!;
  const leg = (9 + km(a, b) / 320) / CRAFT[p.k].speed * 1000;
  const n = (now + p.u * 7919) / leg;
  const back = Math.floor(n) % 2 === 1;
  const t = n - Math.floor(n);
  const l = arc(a, b);
  const f = Math.min(47.999, Math.max(0, (back ? 1 - t : t) * 48));
  const i = Math.floor(f);
  let [p0, p1] = [l[i], l[i + 1]];
  if (Math.abs(p1[0] - p0[0]) > 400) p1 = p0;
  const [x, y] = [p0[0] + (p1[0] - p0[0]) * (f - i), p0[1] + (p1[1] - p0[1]) * (f - i)];
  const k = p1 === p0 ? Math.max(0, i - 1) : i;
  const dir = Math.atan2(l[k + 1][1] - l[k][1], l[k + 1][0] - l[k][0]) / RAD;
  return { x, y, r: dir + (back ? 180 : 0) };
}

/* ---------- Colis express ---------- */
const EVERY = 6 * 60_000;
/** Un avion transporte parfois un colis : le toucher sur la carte rapporte une prime. */
export const parcelIn = () => Math.max(0, read('parcel', 0) + EVERY - Date.now());
export function parcel(): Plane | null {
  const l = company().fleet.filter((p) => p.line);
  return l.length && !parcelIn() ? l[Math.floor(read('parcel', 0) / 1000) % l.length] : null;
}
export function takeParcel(): number {
  const p = parcel();
  if (!p) return 0;
  const n = Math.round(15 + lineRate(p.k, ...p.line!) * 1.2 + Math.random() * 15);
  write('parcel', Date.now());
  write('parcels', read('parcels', 0) + 1);
  addMiles(n);
  if (read('parcels', 0) >= 20) unlock('parcel20');
  return n;
}
// Une partie gagnée avance l'arrivée du prochain colis.
onResult((r) => r.won && read('parcel', 0) && write('parcel', read('parcel', 0) - 2 * 60_000));
