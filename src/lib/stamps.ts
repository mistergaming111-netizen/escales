import { MONUMENTS } from '../data/monuments';
import { L } from './i18n';
import { addMiles, read, spend, unlock, write } from './storage';
import { BY_ID, zoneName, type Zone } from './world';

/* Timbres de collection : on les trouve dans des pochettes payées en miles gagnés en jouant. */
export type Rarity = 'common' | 'rare' | 'legend';
export interface Stamp {
  id: string;
  serie: string;
  rarity: Rarity;
  name: string;
  kind: 'shape' | 'monu' | 'error';
  ref: string;
  /** Valeur imprimée sur le timbre. */
  face: string;
}
const SHAPES: Record<Zone, string[]> = {
  eur: ['ITA', 'ESP', 'GBR', 'NOR', 'PRT', 'GRC', 'ISL', 'HRV'],
  afr: ['EGY', 'ZAF', 'MAR', 'SEN', 'COD', 'MDG', 'SOM', 'NGA'],
  asi: ['JPN', 'IND', 'CHN', 'TUR', 'KOR', 'VNM', 'IDN', 'MNG'],
  nam: ['USA', 'CAN', 'MEX', 'CUB', 'PAN', 'CRI', 'HTI', 'GTM'],
  sam: ['BRA', 'ARG', 'CHL', 'PER', 'COL', 'URY', 'ECU', 'GUY'],
  oce: ['AUS', 'NZL', 'PNG', 'FJI', 'SLB', 'VUT'],
};
const FACES = ['0,10', '0,20', '0,35', '0,50', '0,65', '0,80', '1,00', '1,20'];
const LEGEND = ['FRA', 'EGY', 'IND', 'CHN', 'USA', 'JPN'];
export const STAMPS: Stamp[] = [
  ...(Object.keys(SHAPES) as Zone[]).flatMap((z) => SHAPES[z].map((id, i): Stamp => ({ id: `s:${id}`, serie: z, rarity: i < 5 && !(z === 'oce' && i > 3) ? 'common' : 'rare', name: BY_ID[id].name, kind: 'shape', ref: id, face: FACES[i] }))),
  ...MONUMENTS.map((m): Stamp => ({ id: `m:${m.id}`, serie: 'monu', rarity: LEGEND.includes(m.id) ? 'legend' : 'rare', name: m.name, kind: 'monu', ref: m.id, face: LEGEND.includes(m.id) ? '5,00' : '2,50' })),
  ...([['flip', L('Avion renversé', 'Upside-down plane')], ['double', L('Double frappe', 'Double strike')], ['shift', L('Couleurs décalées', 'Shifted colours')], ['blank', L('Couleur oubliée', 'Missing colour')], ['cut', L('Sans dentelure', 'No perforations')], ['proof', L('Épreuve en or', 'Gold proof')]] as const).map(([id, name]): Stamp => ({ id: `e:${id}`, serie: 'error', rarity: 'legend', name, kind: 'error', ref: id, face: '1,00' })),
];
export const SERIES = [
  ...(Object.keys(SHAPES) as Zone[]).map((z) => ({ id: z as string, name: zoneName(z), pay: 200, text: L('Les contours du continent.', 'Outlines of the continent.') })),
  { id: 'monu', name: L('Merveilles', 'Wonders'), pay: 800, text: L('Vingt monuments, dont six légendaires.', 'Twenty monuments, six of them legendary.') },
  { id: 'error', name: L('Erreurs d’impression', 'Printing errors'), pay: 1000, text: L('Les timbres ratés sont les plus recherchés.', 'Misprints are the ones collectors chase.') },
];
export const RARITY: Record<Rarity, { name: string; swap: number }> = { common: { name: L('Commun', 'Common'), swap: 6 }, rare: { name: L('Rare', 'Rare'), swap: 20 }, legend: { name: L('Légendaire', 'Legendary'), swap: 80 } };

export type PackId = 'plain' | 'fine' | 'royal';
export interface Pack {
  id: PackId;
  name: string;
  price: number;
  size: number;
  /** Chances de chaque timbre, en pour cent : rare, légendaire. Le reste est commun. */
  rare: number;
  legend: number;
  /** Rareté garantie pour le dernier timbre. */
  sure?: Rarity;
}
export const PACKS: Pack[] = [
  { id: 'plain', name: L('Pochette ordinaire', 'Plain packet'), price: 120, size: 4, rare: 20, legend: 2 },
  { id: 'fine', name: L('Pochette de collection', 'Collector’s packet'), price: 350, size: 5, rare: 34, legend: 6, sure: 'rare' },
  // Seulement offerte, au trentième jour de suite.
  { id: 'royal', name: L('Pochette cachetée', 'Sealed packet'), price: 0, size: 5, rare: 50, legend: 15, sure: 'legend' },
];
export const cost = (p: Pack) => Math.round(p.price * (read<Record<string, string>>('seals', {}).eur ? 0.8 : 1));
export const packs = (): Record<PackId, number> => ({ plain: 0, fine: 0, royal: 0, ...read('packs', {}) });
export const addPacks = (id: PackId, n: number) => write('packs', { ...packs(), [id]: packs()[id] + n });
export const album = (): Record<string, number> => read('album', {});
export const have = () => STAMPS.filter((s) => album()[s.id]).length;

export interface Pull {
  stamp: Stamp;
  fresh: boolean;
  /** Miles rendus pour un double. */
  swap: number;
}
/** Ouvre une pochette offerte si possible, sinon l'achète. Rend null si les miles manquent. */
export function openPack(p: Pack): { pulls: Pull[]; series: string[] } | null {
  if (packs()[p.id] > 0) addPacks(p.id, -1);
  else if (!p.price || !spend(cost(p))) return null;
  const book = { ...album() };
  const pulls = Array.from({ length: p.size }, (_, i): Pull => {
    const r = Math.random() * 100;
    let rarity: Rarity = r < p.legend ? 'legend' : r < p.legend + p.rare ? 'rare' : 'common';
    if (i === p.size - 1 && p.sure && (rarity === 'common' || p.sure === 'legend')) rarity = p.sure;
    const pool = STAMPS.filter((s) => s.rarity === rarity);
    const stamp = pool[Math.floor(Math.random() * pool.length)];
    const fresh = !book[stamp.id];
    book[stamp.id] = (book[stamp.id] ?? 0) + 1;
    return { stamp, fresh, swap: fresh ? 0 : RARITY[rarity].swap };
  });
  write('album', book);
  addMiles(pulls.reduce((a, x) => a + x.swap, 0));
  const paid = read<string[]>('series', []);
  const done = SERIES.filter((s) => !paid.includes(s.id) && STAMPS.filter((x) => x.serie === s.id).every((x) => book[x.id]));
  if (done.length) {
    write('series', [...paid, ...done.map((s) => s.id)]);
    done.forEach((s) => addMiles(s.pay));
  }
  if (have() >= 36) unlock('album36');
  if (have() >= STAMPS.length) unlock('album72');
  return { pulls, series: done.map((s) => s.name) };
}
