import { L } from './i18n';
import { todayKey } from './random';
import { addPacks } from './stamps';
import { addMiles, days, MAX_JOKERS, read, unlock, write } from './storage';

/** Rose des vents : huit directions de même taille, mais pas de même probabilité. Les chances sont affichées. */
export const WINDS: { name: string; short: string; w: number; give: () => void }[] = [
  { name: L('1 500 miles et la pochette cachetée, le gros lot', '1,500 miles and the sealed packet, the jackpot'), short: L('Gros lot', 'Jackpot'), w: 2, give: () => (addMiles(1500), addPacks('royal', 1), unlock('compass')) },
  { name: L('60 miles', '60 miles'), short: '60', w: 24, give: () => addMiles(60) },
  { name: L('Une pochette de timbres', 'A stamp packet'), short: L('Timbres', 'Stamps'), w: 15, give: () => addPacks('plain', 1) },
  { name: L('110 miles', '110 miles'), short: '110', w: 19, give: () => addMiles(110) },
  { name: L('Une pochette de collection', 'A collector’s packet'), short: L('Collection', 'Collector'), w: 7, give: () => addPacks('fine', 1) },
  { name: L('80 miles', '80 miles'), short: '80', w: 20, give: () => addMiles(80) },
  { name: L('Un joker de série, ou 150 miles si tu en as déjà deux', 'A streak joker, or 150 miles if you already have two'), short: 'Joker', w: 6, give: () => { const d = days(); if (d.jokers >= MAX_JOKERS) addMiles(150); else write('days', { ...d, jokers: d.jokers + 1 }); } },
  { name: L('250 miles', '250 miles'), short: '250', w: 7, give: () => addMiles(250) },
];
export const spinsLeft = () => (read('wheel', '') === todayKey() ? 0 : 1);
/** Tire une direction. Le tour du jour est consommé et le lot donné tout de suite. */
export function spin(): number | null {
  if (!spinsLeft()) return null;
  write('wheel', todayKey());
  let x = Math.random() * WINDS.reduce((n, s) => n + s.w, 0);
  const i = Math.max(0, WINDS.findIndex((s) => (x -= s.w) < 0));
  WINDS[i].give();
  return i;
}
