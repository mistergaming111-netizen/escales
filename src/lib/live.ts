import { addMiles, onResult, read, unlock, write, type ModeKey } from './storage';

/* Série de victoires : chaque partie gagnée d'affilée rapporte un peu plus de miles. */
export interface Aftermath { mode: ModeKey; won: boolean; combo: number; bonus: number }
const ears = new Set<(a: Aftermath) => void>();
export const onAftermath = (f: (a: Aftermath) => void) => (ears.add(f), () => void ears.delete(f));
export const combo = () => read('combo', 0);
/** +10 % de miles par victoire d'affilée, plafonné à +50 %. */
export const comboRate = (n: number) => Math.min(5, Math.max(0, n - 1)) * 0.1;
onResult((r) => {
  const n = r.won ? combo() + 1 : 0;
  write('combo', n);
  if (n >= 5) unlock('combo5');
  if (n >= 15) unlock('combo15');
  const bonus = r.won ? Math.round(r.points * comboRate(n)) : 0;
  if (bonus) addMiles(bonus);
  ears.forEach((f) => f({ mode: r.mode, won: r.won, combo: n, bonus }));
});
