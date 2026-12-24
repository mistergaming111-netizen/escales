import { grantWare } from './look';
import { L } from './i18n';
import { addPacks } from './stamps';
import { addMiles, onResult, read, unlock, write } from './storage';

/** Quatre fois par an, la même destination attire tous les voyageurs. */
export type SeasonId = 'winter' | 'spring' | 'summer' | 'dead';
export interface Season { id: SeasonId; name: string; land: string; one: string; many: string; from: [number, number]; to: [number, number]; text: string }
export const SEASONS: Season[] = [
  { id: 'winter', land: 'FIN', name: L('Escale en Laponie', 'Stopover in Lapland'), one: L('grelot', 'sleigh bell'), many: L('grelots', 'sleigh bells'), from: [12, 5], to: [1, 8], text: L('Nuit polaire et traîneaux. Chaque partie rapporte des grelots.', 'Polar night and sleighs. Every game brings sleigh bells.') },
  { id: 'spring', land: 'JPN', name: L('Escale à Kyoto', 'Stopover in Kyoto'), one: L('fleur de cerisier', 'cherry blossom'), many: L('fleurs de cerisier', 'cherry blossoms'), from: [3, 20], to: [4, 25], text: L('Les cerisiers sont en fleurs. Chaque partie en rapporte.', 'The cherry trees are in bloom. Every game brings blossoms.') },
  { id: 'summer', land: 'BRB', name: L('Escale aux Caraïbes', 'Stopover in the Caribbean'), one: L('noix de coco', 'coconut'), many: L('noix de coco', 'coconuts'), from: [7, 1], to: [8, 31], text: L('Sable blanc et alizés. Chaque partie rapporte des noix de coco.', 'White sand and trade winds. Every game brings coconuts.') },
  { id: 'dead', land: 'MEX', name: L('Escale à Oaxaca', 'Stopover in Oaxaca'), one: L('crâne en sucre', 'sugar skull'), many: L('crânes en sucre', 'sugar skulls'), from: [10, 15], to: [11, 3], text: L('Le Jour des morts se prépare. Chaque partie rapporte des crânes en sucre.', 'The Day of the Dead is coming. Every game brings sugar skulls.') },
];
export function season(d = new Date()): Season | null {
  const n = (d.getMonth() + 1) * 100 + d.getDate();
  return SEASONS.find((s) => { const [a, b] = [s.from[0] * 100 + s.from[1], s.to[0] * 100 + s.to[1]]; return a <= b ? n >= a && n <= b : n >= a || n <= b; }) ?? null;
}
/** Une édition par an : celle de l'hiver porte l'année de son mois de décembre. */
const edition = (s: Season, d = new Date()) => `${s.id}${d.getFullYear() - Number(s.from[0] > s.to[0] && d.getMonth() + 1 <= s.to[0])}`;
export function seasonDays(s: Season, d = new Date()): number {
  const end = new Date(d.getFullYear() + Number(s.from[0] > s.to[0] && d.getMonth() + 1 >= s.from[0]), s.to[0] - 1, s.to[1] + 1);
  return Math.max(1, Math.ceil((end.getTime() - d.getTime()) / 86_400_000));
}
export const PRIZES: { at: number; name: string; give: (s: Season) => void }[] = [
  { at: 3, name: L('100 miles', '100 miles'), give: () => addMiles(100) },
  { at: 8, name: L('Une pochette de timbres', 'A stamp packet'), give: () => addPacks('plain', 1) },
  { at: 16, name: L('L’encre de la saison', 'The season’s ink'), give: (s) => grantWare(`ink:${s.id}`) },
  { at: 28, name: L('Une pochette de collection', 'A collector’s packet'), give: () => addPacks('fine', 1) },
  { at: 45, name: L('La couverture de la saison', 'The season’s passport cover'), give: (s) => grantWare(`cover:${s.id}`) },
  { at: 70, name: L('La pochette cachetée et 500 miles', 'The sealed packet and 500 miles'), give: () => (addPacks('royal', 1), addMiles(500), unlock('season')) },
];
export const seasonState = (s: Season) => read(`season:${edition(s)}`, { n: 0, taken: 0 });
export const seasonReady = () => {
  const s = season();
  if (!s) return 0;
  const x = seasonState(s);
  return PRIZES.filter((p) => p.at <= x.n).length - x.taken;
};
export function takeSeason(): string | null {
  const s = season();
  if (!s || seasonReady() < 1) return null;
  const x = seasonState(s);
  write(`season:${edition(s)}`, { ...x, taken: x.taken + 1 });
  PRIZES[x.taken].give(s);
  return PRIZES[x.taken].name;
}
onResult((r) => {
  const s = season();
  if (s) write(`season:${edition(s)}`, { ...seasonState(s), n: seasonState(s).n + (r.won ? 2 : 1) + Number(r.daily) });
});
export const decorOn = () => read('decor', true);
