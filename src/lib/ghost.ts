import { todayKey } from './random';
import { read, recordResult, unlock, write } from './storage';

/** Course au fantôme : le meilleur vol du joueur est rejoué en face de lui. */
export const LAPS = 12;
export const PENALTY = 2000;
export interface Run { at: string; marks: number[] }
const HOUSE: Run = { at: '', marks: Array.from({ length: LAPS }, (_, i) => (i + 1) * 5000) };
export const ghost = () => read<Run>('ghost', HOUSE);
/** Avancée (0 à LAPS) à l'instant t, avec une progression continue entre deux réponses. */
export function posAt(marks: number[], t: number): number {
  const i = marks.findIndex((m) => m > t);
  if (i < 0) return marks.length;
  const a = i ? marks[i - 1] : 0;
  return i + Math.min(0.92, ((t - a) / (marks[i] - a)) * 0.92);
}
export function finish(marks: number[], found: string[]): { won: boolean; gap: number; points: number } {
  const g = ghost();
  const [mine, theirs] = [marks[marks.length - 1], g.marks[g.marks.length - 1]];
  const won = mine < theirs;
  if (won) {
    write('ghost', { at: todayKey(), marks } satisfies Run);
    if (g.at) unlock('ghost');
  }
  const first = read('ghost:day', '') !== todayKey();
  if (first) write('ghost:day', todayKey());
  const points = (first ? 60 : 15) + (won ? 40 : 0);
  // Finir la course compte comme une partie gagnée, même derrière le fantôme.
  recordResult({ mode: 'ghost', daily: false, won: true, points, found, mark: won ? 1 : 0 });
  return { won, gap: Math.abs(mine - theirs), points };
}
