import rows from '../data/countries.json';
import places from '../data/places.json';
import raw from '../data/world.json';
import { getLang } from './i18n';

export type Zone = 'afr' | 'asi' | 'eur' | 'nam' | 'sam' | 'oce';
export interface Country {
  id: string;
  name: string;
  /** Le nom dans les deux langues, pour la recherche. */
  both: string[];
  capital: string;
  /** Centre du pays : [latitude, longitude]. */
  at: [number, number];
  cap: [number, number];
  area: number;
  pop: number;
  zone: Zone;
  sub: string;
  currencies: string[];
  languages: string[];
  near: string[];
}
const en = getLang() === 'en';
const ALIAS: Record<string, string[]> = {
  USA: ['USA', 'Etats Unis d’Amérique', 'America'], GBR: ['UK', 'Angleterre', 'England', 'Grande-Bretagne', 'Great Britain'], COD: ['RDC', 'RD Congo', 'Congo-Kinshasa', 'DRC'], COG: ['Congo-Brazzaville', 'Congo'],
  SWZ: ['Swaziland'], MMR: ['Burma', 'Myanmar'], CZE: ['République tchèque', 'Czech Republic'], ARE: ['EAU', 'Émirats', 'UAE'], CAF: ['Centrafrique', 'RCA', 'CAR'], NLD: ['Hollande', 'Holland'], CIV: ['Cote d’Ivoire'], CPV: ['Cabo Verde'],
  TUR: ['Türkiye', 'Turkiye'], SLV: ['El Salvador'], TLS: ['Timor-Leste'], BLR: ['Bélarus'], VAT: ['Saint-Siège', 'Holy See'], MUS: ['Île Maurice'], MKD: ['Macédoine', 'Macedonia'], NZL: ['NZ'], SAU: ['KSA'],
};
export const COUNTRIES: Country[] = rows.map((r) => ({
  id: r.id, name: en ? r.en : r.fr, both: [r.fr, r.en, ...(ALIAS[r.id] ?? [])], capital: en ? r.capEn : r.capFr, at: r.at as [number, number], cap: r.cap as [number, number], area: r.area, pop: r.pop, zone: r.zone as Zone,
  sub: en ? r.subEn : r.subFr, currencies: en ? r.curEn : r.curFr, languages: en ? r.lanEn : r.lanFr, near: r.near,
}));
export const BY_ID: Record<string, Country> = Object.fromEntries(COUNTRIES.map((c) => [c.id, c]));
export const flagUrl = (id: string) => `./flags/${id.toLowerCase()}.svg`;

/** Capitales au statut disputé ou en cours de changement : jamais demandées dans les jeux. */
const NO_CAPITAL = new Set(['ISR', 'PSE', 'GNQ', 'NRU', 'LKA', 'BOL', 'ZAF']);
export const WITH_CAPITAL = COUNTRIES.filter((c) => !NO_CAPITAL.has(c.id));
/** Les plus connus d'abord : grands, peuplés ou européens. Sert à doser la difficulté. */
export const FAMOUS = COUNTRIES.filter((c) => c.pop > 9_000_000 || c.area > 400_000 || (c.zone === 'eur' && c.pop > 1_000_000));

/* ---------- Géométrie ---------- */
export type Ring = [number, number][];
export interface Shape {
  id: string;
  tint: number;
  polys: Ring[][];
}
const [sx, sy] = raw.s;
const [ox, oy] = raw.o;
export const ARCS: Ring[] = (raw.arcs as [number, number][][]).map((a) => {
  let x = 0;
  let y = 0;
  return a.map(([dx, dy]) => [(x += dx) * sx + ox, (y += dy) * sy + oy]);
});
const ring = (ids: number[]): Ring => ids.flatMap((i, k) => {
  const pts = i >= 0 ? ARCS[i] : [...ARCS[~i]].reverse();
  return k ? pts.slice(1) : pts;
});
/** Formes brutes : listes de numéros d'arcs. */
export const SHAPE_ARCS = raw.shapes as { id: string; t: number; a: number[][][] }[];
export const SHAPES: Shape[] = raw.shapes.map((s) => ({ id: s.id, tint: s.t, polys: (s.a as number[][][]).map((p) => p.map(ring)) }));
export const SHAPE_OF: Record<string, Shape> = Object.fromEntries(SHAPES.filter((s) => s.id).map((s) => [s.id, s]));

const RAD = Math.PI / 180;
export type LatLon = [number, number];
/** Distance à vol d'oiseau, en kilomètres. */
export function distance([a, b]: LatLon, [c, d]: LatLon): number {
  const h = Math.sin(((c - a) * RAD) / 2) ** 2 + Math.cos(a * RAD) * Math.cos(c * RAD) * Math.sin(((d - b) * RAD) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
/** Cap à suivre pour aller du premier point au second, en degrés depuis le nord. */
export function bearing([a, b]: LatLon, [c, d]: LatLon): number {
  const y = Math.sin((d - b) * RAD) * Math.cos(c * RAD);
  const x = Math.cos(a * RAD) * Math.sin(c * RAD) - Math.sin(a * RAD) * Math.cos(c * RAD) * Math.cos((d - b) * RAD);
  return (Math.atan2(y, x) / RAD + 360) % 360;
}
/** Points répartis sur le contour, pour mesurer l'écart entre deux frontières. */
const edges = new Map<string, LatLon[]>();
function edge(id: string): LatLon[] {
  let e = edges.get(id);
  if (!e) {
    const pts = (SHAPE_OF[id]?.polys ?? []).flatMap((p) => p[0]).map(([x, y]) => [y, x] as LatLon);
    const step = Math.max(1, Math.floor(pts.length / 90));
    e = pts.length ? pts.filter((_, i) => i % step === 0) : [BY_ID[id].at];
    edges.set(id, e);
  }
  return e;
}
/** Distance entre les frontières les plus proches : 0 pour deux voisins. */
export function gap(a: string, b: string): number {
  if (a === b || BY_ID[a].near.includes(b)) return 0;
  let best = Infinity;
  for (const p of edge(a)) for (const q of edge(b)) best = Math.min(best, distance(p, q));
  return best;
}
/** Plus court chemin de pays voisins, extrémités comprises. */
export function route(a: string, b: string): string[] | null {
  const from: Record<string, string> = { [a]: a };
  const queue = [a];
  while (queue.length) {
    const n = queue.shift()!;
    if (n === b) {
      const path = [b];
      while (path[0] !== a) path.unshift(from[path[0]]);
      return path;
    }
    for (const m of BY_ID[n].near) if (!(m in from)) (from[m] = n), queue.push(m);
  }
  return null;
}

/* ---------- Projection Natural Earth, dessinée pour les planisphères ---------- */
export const MAP_W = 1000;
const K = MAP_W / (2 * Math.PI * 0.8707);
const yOf = (p: number) => {
  const p2 = p * p;
  const p4 = p2 * p2;
  return p * (1.007226 + p2 * (0.015085 + p4 * (-0.044475 + 0.028874 * p2 - 0.005916 * p4)));
};
const xOf = (p: number) => {
  const p2 = p * p;
  const p4 = p2 * p2;
  return 0.8707 - 0.131979 * p2 + p4 * (-0.013791 + p4 * (0.003971 * p2 - 0.001529 * p4));
};
const TOP = yOf(84 * RAD) * K;
export const MAP_H = TOP + yOf(58 * RAD) * K;
export const project = (lon: number, lat: number): [number, number] => [MAP_W / 2 + lon * RAD * xOf(lat * RAD) * K, TOP - yOf(lat * RAD) * K];
export function unproject(x: number, y: number): [number, number] {
  const ty = (TOP - y) / K;
  let p = ty;
  for (let i = 0; i < 12; i++) {
    const d = (yOf(p + 1e-5) - yOf(p - 1e-5)) / 2e-5;
    p -= (yOf(p) - ty) / d;
  }
  return [Math.max(-180, Math.min(180, (x - MAP_W / 2) / K / xOf(p) / RAD)), p / RAD];
}
const f1 = (n: number) => n.toFixed(2);
const pathOf = (rings: Ring[], pt: (lon: number, lat: number) => [number, number]) => rings.map((r) => `M${r.map(([x, y]) => pt(x, y).map(f1).join(' ')).join('L')}Z`).join('');
/** Les terres qui franchissent le 180e méridien sont déroulées, puis dessinées une fois de chaque côté. */
const unroll = (r: Ring): Ring[] => {
  let shift = 0;
  const flat = r.map(([x, y], i): [number, number] => {
    if (i && x - r[i - 1][0] > 180) shift -= 360;
    if (i && x - r[i - 1][0] < -180) shift += 360;
    return [x + shift, y];
  });
  const [lo, hi] = [Math.min(...flat.map((p) => p[0])), Math.max(...flat.map((p) => p[0]))];
  const move = (d: number) => flat.map(([x, y]): [number, number] => [x + d, y]);
  return [flat, ...(hi > 180 ? [move(-360)] : []), ...(lo < -180 ? [move(360)] : [])];
};
export const MAP_PATHS = SHAPES.map((s) => ({ id: s.id, tint: s.tint, d: pathOf(s.polys.flat().flatMap(unroll), project) }));
/** Bord du planisphère. */
export const MAP_EDGE = `M${[...Array.from({ length: 36 }, (_, i) => project(-180, -58 + i * 4).map(f1).join(' ')), ...Array.from({ length: 36 }, (_, i) => project(180, 82 - i * 4).map(f1).join(' '))].join('L')}Z`;

export interface Frame {
  d: string;
  /** Longitude et latitude vers le carré de 100, et retour. */
  pt: (lon: number, lat: number) => [number, number];
  inv: (x: number, y: number) => [number, number];
}
/** Pays seul, cadré dans un carré de 100. Les territoires lointains sont laissés de côté. */
export function frame(id: string): Frame | null {
  const shape = SHAPE_OF[id];
  if (!shape) return null;
  const lon0 = BY_ID[id].at[1];
  const wrap = (x: number) => ((x - lon0 + 540) % 360) - 180;
  const box = (r: Ring) => r.reduce((b, [x, y]) => [Math.min(b[0], wrap(x)), Math.min(b[1], y), Math.max(b[2], wrap(x)), Math.max(b[3], y)], [999, 999, -999, -999]);
  const list = shape.polys.map((p) => ({ p, b: box(p[0]) })).sort((a, b) => (b.b[2] - b.b[0]) * (b.b[3] - b.b[1]) - (a.b[2] - a.b[0]) * (a.b[3] - a.b[1]));
  const main = list[0].b;
  const reach = Math.max(main[2] - main[0], main[3] - main[1], 0.3);
  const size = (b: number[]) => (b[2] - b[0]) * (b[3] - b[1]);
  // Une grande île reste dans le cadre même un peu loin, un îlot seulement tout près.
  const keep = list.filter(({ b }) => Math.max(b[0] - main[2], main[0] - b[2], b[1] - main[3], main[1] - b[3]) < reach * (size(b) > size(main) * 0.12 ? 0.62 : 0.25));
  const all = keep.map((k) => k.b).reduce((a, b) => [Math.min(a[0], b[0]), Math.min(a[1], b[1]), Math.max(a[2], b[2]), Math.max(a[3], b[3])]);
  const midLat = (all[1] + all[3]) / 2;
  const squeeze = Math.cos(midLat * RAD);
  const w = (all[2] - all[0]) * squeeze;
  const h = all[3] - all[1];
  const k = 92 / Math.max(w, h);
  const mid = (all[0] + all[2]) / 2;
  const pt = (x: number, y: number): [number, number] => [50 + (wrap(x) - mid) * squeeze * k, 50 - (y - midLat) * k];
  return { d: pathOf(keep.flatMap((q) => q.p), pt), pt, inv: (x, y) => [lon0 + mid + (x - 50) / squeeze / k, midLat - (y - 50) / k] };
}
export const outline = (id: string): string => frame(id)?.d ?? '';
/** Autres terres dessinées dans le cadre d'un pays. */
export const around = (id: string, others: string[], pt: Frame['pt']): string => others.map((o) => pathOf((SHAPE_OF[o]?.polys ?? []).flat().filter((r) => {
  const xs = r.map(([x, y]) => pt(x, y)[0]);
  return o !== id && Math.max(...xs) > -20 && Math.min(...xs) < 120 && Math.max(...xs.map((v, i) => (i ? Math.abs(v - xs[i - 1]) : 0))) < 400;
}), pt)).join('');
/** Pays dont le contour simplifié reste reconnaissable. */
export const DRAWABLE = COUNTRIES.filter((c) => c.area > 2500 && (SHAPE_OF[c.id]?.polys ?? []).some((p) => p[0].length > 14));

/** Pays sans accès à la mer. */
export const LANDLOCKED = new Set('AFG AND ARM AUT AZE BDI BFA BLR BOL BTN BWA CAF CHE CZE ETH HUN KAZ KGZ LAO LIE LSO LUX MDA MKD MLI MNG MWI NER NPL PRY RWA SMR SRB SSD SVK SWZ TCD TJK TKM UGA UZB VAT XKX ZMB ZWE'.split(' '));

/* ---------- Villes et liaisons ---------- */
export interface City {
  /** Nom français : sert aussi d'identifiant dans la sauvegarde. */
  id: string;
  name: string;
  /** [latitude, longitude] */
  at: [number, number];
}
const RAWCITY = places.cities as unknown as Record<string, [string, string, number, number][]>;
const cityCache = new Map<string, City[]>();
/** Cinq villes au plus par pays, toutes visibles dans le cadre du pays. */
export function citiesOf(id: string): City[] {
  let list = cityCache.get(id);
  if (!list) {
    const f = RAWCITY[id]?.length ? frame(id) : null;
    list = f ? RAWCITY[id].filter(([, , la, lo]) => f.pt(lo, la).every((v) => v > 2 && v < 98)).slice(0, 5).map(([fr, eng, la, lo]) => ({ id: fr, name: en ? eng : fr, at: [la, lo] })) : [];
    cityCache.set(id, list);
  }
  return list;
}
export const SEA = places.sea as Record<string, string[]>;
/** Pays accessibles depuis un autre, par la terre ou par la mer. */
export const links = (id: string): string[] => [...BY_ID[id].near, ...SEA[id]];

export const ZONES: { id: Zone; name: string }[] = [
  { id: 'eur', name: 'Europe' }, { id: 'afr', name: en ? 'Africa' : 'Afrique' }, { id: 'asi', name: en ? 'Asia' : 'Asie' }, { id: 'nam', name: en ? 'North America' : 'Amérique du Nord' }, { id: 'sam', name: en ? 'South America' : 'Amérique du Sud' }, { id: 'oce', name: en ? 'Oceania' : 'Océanie' },
];
export const zoneName = (z: Zone) => ZONES.find((x) => x.id === z)!.name;
export const fold = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();
const EXACT = new Map(COUNTRIES.flatMap((c) => c.both.map((n) => [fold(n), c] as const)));
export const byName = (s: string) => EXACT.get(fold(s));
