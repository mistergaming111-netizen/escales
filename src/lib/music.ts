import { useEffect, useState } from 'react';
import { L } from './i18n';
import { audioCtx, busNode, note, noiseBuffer, puff } from './mixer';

/** Musiques originales et ambiance de port, jouées note à note par le navigateur. */
interface Track {
  id: string;
  name: string;
  note: string;
  /** Durée d'un pas, en secondes. */
  step: number;
  play: (i: number, t: number, step: number) => void;
}
const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
const reed = (m: number, t: number, d: number, g: number) => {
  note('music', hz(m) * 0.997, t, d, g * 0.45, 'sawtooth', undefined, 0.04);
  note('music', hz(m) * 1.004, t, d, g * 0.3, 'square', undefined, 0.04);
};
const pluck = (m: number, t: number, d: number, g: number) => note('music', hz(m), t, d, g, 'triangle', undefined, 0.004);

const WALTZ = [[57, 60, 64], [57, 60, 64], [62, 65, 69], [62, 65, 69], [55, 59, 62], [55, 59, 62], [60, 64, 67], [52, 56, 59]];
const WALTZ_AIR = [76, 0, 74, 72, 0, 71, 69, 0, 72, 77, 0, 74, 74, 0, 72, 71, 0, 67, 72, 0, 76, 71, 0, 68, 76, 0, 79, 81, 0, 79, 77, 0, 76, 74, 0, 0, 74, 0, 71, 79, 0, 77, 76, 0, 0, 0, 0, 0];
const BOSSA = [[45, 60, 64, 67], [45, 60, 64, 67], [50, 60, 65, 69], [43, 59, 65, 71], [48, 59, 64, 67], [53, 57, 64, 69], [47, 57, 62, 65], [40, 56, 62, 68]];
const BOSSA_AIR = [76, 0, 0, 74, 0, 0, 72, 0, 71, 0, 0, 72, 0, 0, 0, 0, 77, 0, 0, 76, 0, 0, 74, 0, 71, 0, 0, 0, 74, 0, 0, 0, 72, 0, 0, 71, 0, 0, 67, 0, 69, 0, 0, 0, 0, 0, 0, 0, 69, 0, 0, 71, 0, 0, 74, 0, 68, 0, 0, 0, 0, 0, 0, 0];
const SLEEPER = [[50, 57, 62, 66], [47, 54, 59, 62], [43, 50, 59, 62], [45, 52, 57, 64]];

export const TRACKS: Track[] = [
  {
    id: 'valse', name: L('Valse du quai', 'Quayside waltz'), note: L('Accordéon et contrebasse', 'Accordion and double bass'), step: 0.29,
    play: (i, t, s) => {
      const c = WALTZ[Math.floor(i / 3) % 8];
      if (i % 3 === 0) pluck(c[0] - 12, t, 0.5, 0.13);
      else c.forEach((m) => reed(m, t, s * 0.5, 0.022));
      const a = WALTZ_AIR[i % 48];
      if (a && Math.floor(i / 48) % 3 !== 2) reed(a, t, s * 1.5, 0.05);
    },
  },
  {
    id: 'bossa', name: L('Terrasse au soleil', 'Sunny terrace'), note: L('Guitare et balais', 'Guitar and brushes'), step: 0.2,
    play: (i, t) => {
      const c = BOSSA[Math.floor(i / 8) % 8];
      const k = i % 16;
      if (k % 8 === 0) pluck(c[0], t, 0.6, 0.14);
      if (k % 8 === 6) pluck(c[0] + 7, t, 0.3, 0.09);
      if ([0, 3, 6, 10, 12].includes(k)) c.slice(1).forEach((m, n) => pluck(m, t + n * 0.008, 0.45, 0.045));
      if (i % 2 === 0) puff('music', t, 0.06, i % 4 === 2 ? 0.02 : 0.01, 5200, 4200, 0.8);
      const a = BOSSA_AIR[i % 64];
      if (a && Math.floor(i / 64) % 2) note('music', hz(a), t, 0.9, 0.06, 'sine', undefined, 0.03);
    },
  },
  {
    id: 'train', name: L('Train de nuit', 'Night train'), note: L('Lent, avec le bruit des rails', 'Slow, with the sound of the rails'), step: 0.32,
    play: (i, t, s) => {
      const c = SLEEPER[Math.floor(i / 16) % 4];
      if (i % 16 === 0) c.forEach((m) => note('music', hz(m), t, s * 17, 0.04, 'sine', undefined, 1.2));
      if (i % 4 < 2) puff('music', t + (i % 4) * -0.08, 0.05, 0.03, 260, 150, 1);
      if ((i * 5) % 8 < 3) pluck(c[(i * 3) % 4] + 12 + (i % 16 > 9 ? 12 : 0), t, 1.4, 0.05);
    },
  },
];

const ON = 'es:music';
const TRACK = 'es:track';
const SEA = 'es:sea';
let timer = 0;
let current = TRACKS.find((t) => t.id === localStorage.getItem(TRACK)) ?? TRACKS[0];
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

export const musicWanted = () => localStorage.getItem(ON) === '1';
export function startMusic() {
  localStorage.setItem(ON, '1');
  const c = audioCtx();
  if (!c || timer) return emit();
  let i = 0;
  let at = c.currentTime + 0.1;
  timer = window.setInterval(() => {
    if (c.state !== 'running') return;
    if (at < c.currentTime) at = c.currentTime + 0.05;
    while (at < c.currentTime + 0.6) {
      current.play(i++, at, current.step);
      at += current.step;
    }
  }, 150);
  emit();
}
export function stopMusic() {
  localStorage.setItem(ON, '0');
  window.clearInterval(timer);
  timer = 0;
  emit();
}
export function setTrack(id: string) {
  current = TRACKS.find((t) => t.id === id) ?? TRACKS[0];
  localStorage.setItem(TRACK, current.id);
  emit();
}
export function useMusic() {
  const read = () => ({ on: timer !== 0, track: current.id });
  const [s, set] = useState(read);
  useEffect(() => {
    const f = () => set(read());
    subs.add(f);
    return () => void subs.delete(f);
  }, []);
  return s;
}

/* ---------- Bord de mer : vagues lentes et mouettes ---------- */
let sea: { stop: () => void } | null = null;
export const seaWanted = () => localStorage.getItem(SEA) === '1';
export function startSea() {
  localStorage.setItem(SEA, '1');
  const c = audioCtx();
  if (!c || sea) return;
  const src = c.createBufferSource();
  src.buffer = noiseBuffer(c);
  src.loop = true;
  const low = c.createBiquadFilter();
  low.type = 'lowpass';
  low.frequency.value = 620;
  const g = c.createGain();
  g.gain.value = 0.11;
  const lfo = c.createOscillator();
  lfo.frequency.value = 0.11;
  const deep = c.createGain();
  deep.gain.value = 0.075;
  lfo.connect(deep).connect(g.gain);
  src.connect(low).connect(g).connect(busNode('sea'));
  src.start();
  lfo.start();
  const gull = window.setInterval(() => {
    if (c.state !== 'running' || Math.random() > 0.45) return;
    const f = 1050 + Math.random() * 350;
    for (let k = 0; k < 2 + Math.floor(Math.random() * 3); k++) note('sea', f * 1.5, c.currentTime + k * 0.28, 0.24, 0.02, 'triangle', f, 0.05);
  }, 7000);
  sea = {
    stop: () => {
      src.stop();
      lfo.stop();
      window.clearInterval(gull);
    },
  };
}
export function stopSea() {
  localStorage.setItem(SEA, '0');
  sea?.stop();
  sea = null;
}
