import { L } from './i18n';
import { read, spend, unlock, write } from './storage';

/** Ce qui s'achète avec des miles : cartes murales, encres et couvertures de passeport. */
export interface Ware {
  id: string;
  name: string;
  price: number;
  /** Cadeau d'une escale de saison : ne s'achète pas. */
  gift?: boolean;
}
export interface Palette extends Ware {
  vars: Record<string, string>;
  land: [string, string, string, string, string];
}
const pal = (id: string, name: string, price: number, vars: Record<string, string>, land: Palette['land']): Palette => ({ id: `map:${id}`, name, price, vars, land });
const DAY = { ink: '16 36 58', 'ink-2': '62 84 108', 'ink-3': '196 208 220', paper: '255 255 255', 'paper-2': '238 244 249', 'paper-3': '221 232 241', sun: '255 201 60' };
export const MAPS: Palette[] = [
  pal('school', L('Salle de classe', 'Classroom'), 0, { ...DAY, sea: '27 108 168', 'sea-deep': '17 78 126', 'sea-light': '92 164 214' }, ['#f6c445', '#f08fa3', '#7cc576', '#b79ad9', '#f2914a']),
  pal('riso', L('Affiche deux encres', 'Two-ink poster'), 500, { ...DAY, sea: '232 79 62', 'sea-deep': '176 45 34', 'sea-light': '248 150 134', sun: '255 226 120' }, ['#1f3a8a', '#3553ad', '#5671c7', '#2b4699', '#7a90d8']),
  pal('forest', L('Carte de randonnée', 'Hiking map'), 700, { ...DAY, sea: '34 112 99', 'sea-deep': '20 78 70', 'sea-light': '110 180 164' }, ['#e9e3a6', '#c5d98a', '#f0c987', '#9cc77c', '#e6a86b']),
  pal('sand', L('Rose des sables', 'Desert rose'), 900, { ...DAY, sea: '176 82 60', 'sea-deep': '126 52 38', 'sea-light': '222 146 120' }, ['#ffe0b0', '#f7c08a', '#ffd0c2', '#f0a878', '#fff0d4']),
  pal('night', L('Vol de nuit', 'Night flight'), 1200, { ink: '232 238 255', 'ink-2': '164 178 216', 'ink-3': '70 84 128', paper: '30 38 74', 'paper-2': '39 49 92', 'paper-3': '52 64 114', sea: '16 20 48', 'sea-deep': '9 11 30', 'sea-light': '60 72 130', sun: '255 210 92' }, ['#f3b63f', '#e8915a', '#c98bd6', '#6fa8e8', '#77c9b0']),
  pal('candy', L('Berlingots', 'Boiled sweets'), 1500, { ...DAY, sea: '126 74 168', 'sea-deep': '88 46 124', 'sea-light': '184 140 220' }, ['#ff8fb8', '#ffd166', '#7fe0c8', '#8fb8ff', '#ffae80']),
];
export const INKS: (Ware & { rgb: string })[] = [
  { id: 'ink:red', name: L('Vermillon', 'Vermilion'), price: 0, rgb: '214 48 32' },
  { id: 'ink:blue', name: L('Bleu douane', 'Customs blue'), price: 200, rgb: '36 72 170' },
  { id: 'ink:green', name: L('Vert consulat', 'Consulate green'), price: 200, rgb: '22 120 72' },
  { id: 'ink:violet', name: L('Violet d’écolier', 'Schoolbook violet'), price: 350, rgb: '122 52 160' },
  { id: 'ink:orange', name: L('Orange balise', 'Beacon orange'), price: 350, rgb: '214 96 10' },
  { id: 'ink:winter', name: L('Aurore boréale', 'Northern lights'), price: 0, gift: true, rgb: '14 128 128' },
  { id: 'ink:spring', name: L('Rose de Kyoto', 'Kyoto pink'), price: 0, gift: true, rgb: '206 52 112' },
  { id: 'ink:summer', name: L('Lagon', 'Lagoon'), price: 0, gift: true, rgb: '0 122 158' },
  { id: 'ink:dead', name: L('Œillet d’Inde', 'Marigold'), price: 0, gift: true, rgb: '196 84 0' },
];
export const COVERS: (Ware & { css: string })[] = [
  { id: 'cover:navy', name: L('Marine', 'Navy'), price: 0, css: '#1d2f5c' },
  { id: 'cover:bordeaux', name: L('Bordeaux', 'Burgundy'), price: 250, css: '#6d1b2f' },
  { id: 'cover:green', name: L('Sapin', 'Fir'), price: 250, css: '#17503c' },
  { id: 'cover:canvas', name: L('Toile rayée', 'Striped canvas'), price: 600, css: 'repeating-linear-gradient(90deg, #c33a2b 0 14px, #a92d20 14px 28px)' },
  { id: 'cover:airmail', name: L('Par avion', 'Airmail'), price: 800, css: 'repeating-linear-gradient(135deg, #c8321f 0 16px, #f4f7fb 16px 32px, #1b6ca8 32px 48px, #f4f7fb 48px 64px)' },
  { id: 'cover:gold', name: L('Diplomatique', 'Diplomatic'), price: 2000, css: 'linear-gradient(135deg, #3a2c08, #b98a1f 45%, #f3d477 55%, #7a5a12)' },
  { id: 'cover:winter', name: L('Nuit polaire', 'Polar night'), price: 0, gift: true, css: 'linear-gradient(170deg, #0d1c3f 0 34%, #1c8f86 48%, #7be3b1 56%, #23508a 68%, #f2f7ff 69%)' },
  { id: 'cover:spring', name: L('Cerisier', 'Cherry tree'), price: 0, gift: true, css: 'radial-gradient(circle at 26% 24%, #fff 0 8px, transparent 9px), radial-gradient(circle at 70% 48%, #fff 0 10px, transparent 11px), radial-gradient(circle at 34% 76%, #fff 0 7px, transparent 8px), #e98bb0' },
  { id: 'cover:summer', name: L('Alizés', 'Trade winds'), price: 0, gift: true, css: 'linear-gradient(180deg, #ffd166 0 30%, #ff8f5a 30% 42%, #17a2b8 42% 78%, #ffe9bf 78%)' },
  { id: 'cover:dead', name: L('Papel picado', 'Papel picado'), price: 0, gift: true, css: 'conic-gradient(from 45deg at 50% 50%, #e0457b 25%, #ffb02e 0 50%, #7b3fa0 0 75%, #18a08b 0) 0 0 / 48px 48px' },
];
export const owned = (w: Ware) => (w.price === 0 && !w.gift) || read<string[]>('owned', []).includes(w.id);
export type Kind = 'map' | 'ink' | 'cover';
export const worn = (k: Kind) => read(`wear:${k}`, k === 'map' ? 'map:school' : k === 'ink' ? 'ink:red' : 'cover:navy');
export function wear(id: string) {
  write(`wear:${id.split(':')[0]}`, id);
  applyLook();
}
export function grantWare(id: string) {
  const l = read<string[]>('owned', []);
  if (!l.includes(id)) write('owned', [...l, id]);
}
export function buy(w: Ware): boolean {
  if (w.gift || owned(w) || !spend(w.price)) return false;
  write('owned', [...read<string[]>('owned', []), w.id]);
  wear(w.id);
  unlock('shop1');
  return true;
}
export const palette = () => MAPS.find((m) => m.id === worn('map')) ?? MAPS[0];
export const cover = () => COVERS.find((c) => c.id === worn('cover')) ?? COVERS[0];
export function applyLook() {
  const p = palette();
  const root = document.documentElement.style;
  document.documentElement.classList.toggle('dark-paper', p.id === 'map:night');
  Object.entries(p.vars).forEach(([k, v]) => root.setProperty(`--${k}`, v));
  p.land.forEach((c, i) => root.setProperty(`--land-${i}`, c));
  root.setProperty('--stamp', (INKS.find((i) => i.id === worn('ink')) ?? INKS[0]).rgb);
  document.querySelector('meta[name="theme-color"]')?.setAttribute('content', `rgb(${p.vars.sea.replace(/ /g, ', ')})`);
}
