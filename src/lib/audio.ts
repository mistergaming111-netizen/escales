import { audioCtx, isMuted, note, puff } from './mixer';

export { isMuted } from './mixer';

/*
 * Palette sonore du bureau de poste d'un port : tampon encreur, papier, sonnette de comptoir,
 * machine à écrire et accordéon. Aucun carillon de cristal, aucune lame de bois.
 */
function tone(freq: number, start: number, dur: number, type: OscillatorType = 'sine', gain = 0.08, slideTo?: number, attack?: number) {
  const c = isMuted() ? null : audioCtx();
  if (c) note('sfx', freq, c.currentTime + start, dur, gain, type, slideTo, attack);
}
function rub(start: number, dur: number, gain: number, from: number, to?: number, q?: number) {
  const c = isMuted() ? null : audioCtx();
  if (c) puff('sfx', c.currentTime + start, dur, gain, from, to, q);
}
/** Le tampon : le bois frappe la table, le caoutchouc se décolle. */
function thunk(start: number, gain = 0.3) {
  tone(118, start, 0.13, 'sine', gain, 52, 0.003);
  rub(start, 0.05, gain * 1.1, 420, 180, 0.8);
  rub(start + 0.1, 0.05, gain * 0.16, 1900, 2600, 3);
}
/** Sonnette de comptoir : un coup net, deux partiels qui battent. */
function bell(start: number, gain = 0.05, f = 2093) {
  tone(f, start, 1.1, 'sine', gain, undefined, 0.002);
  tone(f * 1.006, start, 0.9, 'sine', gain * 0.6, undefined, 0.002);
  tone(f * 2.76, start, 0.25, 'sine', gain * 0.3, undefined, 0.002);
}
/** Anches d'accordéon : deux voix légèrement désaccordées. */
function reed(freq: number, start: number, dur: number, gain = 0.035) {
  tone(freq * 0.996, start, dur, 'sawtooth', gain * 0.5, undefined, 0.03);
  tone(freq * 1.005, start, dur, 'square', gain * 0.35, undefined, 0.03);
}
const key = (start: number, gain = 0.09) => {
  rub(start, 0.018, gain, 3200, 2400, 1.4);
  tone(190, start, 0.025, 'triangle', gain * 0.5, undefined, 0.002);
};

/** Petite vibration sur téléphone, coupée avec le son. */
const buzz = (p: number | number[]) => {
  if (!isMuted() && 'vibrate' in navigator && window.matchMedia('(pointer: coarse)').matches) navigator.vibrate(p);
};

export const sfx = {
  /** Touche de machine à écrire. */
  click() {
    key(0, 0.13);
  },
  /** Bonne réponse : un coup de tampon, puis la sonnette. */
  correct() {
    buzz(18);
    thunk(0);
    bell(0.14);
  },
  /** Mauvaise réponse : la gomme sur le papier, deux allers. */
  wrong() {
    buzz([30, 40, 30]);
    rub(0, 0.11, 0.3, 900, 500, 1.2);
    rub(0.13, 0.15, 0.3, 700, 320, 1.2);
    tone(146.83, 0.02, 0.24, 'triangle', 0.13, 110);
  },
  stamp() {
    thunk(0, 0.34);
  },
  bell() {
    bell(0);
  },
  tick() {
    key(0, 0.035);
  },
  /** Page tournée. */
  paper() {
    rub(0, 0.16, 0.09, 1600, 4200, 0.7);
  },
  /** Petit air d'accordéon, puis le tampon final. */
  victory() {
    buzz([20, 50, 20, 50, 60]);
    const air: [number, number, number][] = [[523.25, 0, 0.16], [659.25, 0.17, 0.16], [783.99, 0.34, 0.3], [659.25, 0.66, 0.14], [783.99, 0.82, 0.14], [1046.5, 0.98, 0.7]];
    air.forEach(([f, t, d]) => reed(f, t, d, 0.07));
    [[261.63, 0], [392, 0.17], [392, 0.34], [349.23, 0.66], [392, 0.82], [261.63, 0.98]].forEach(([f, t]) => reed(f / 2, t, 0.13, 0.08));
    [659.25, 783.99].forEach((f) => reed(f, 0.98, 0.7, 0.04));
    thunk(1.02, 0.36);
    bell(1.16, 0.045);
  },
  /** L'accordéon qui se dégonfle. */
  defeat() {
    [[440, 0], [415.3, 0.28], [349.23, 0.56]].forEach(([f, t]) => reed(f, t, 0.27, 0.1));
    tone(293.66, 0.86, 0.9, 'sawtooth', 0.065, 196, 0.04);
    rub(0.86, 0.9, 0.07, 900, 260, 0.8);
  },
  /** Décollage. */
  plane() {
    rub(0, 1.7, 0.32, 220, 1700, 0.9);
    tone(92, 0, 1.6, 'sawtooth', 0.06, 185, 0.4);
  },
  /** Pays conquis : roulement de tampons, puis deux accords d'accordéon. */
  conquer() {
    [0, 0.08, 0.15, 0.21].forEach((t, i) => thunk(t, 0.12 + i * 0.07));
    [[392, 0.3], [523.25, 0.3], [659.25, 0.3], [523.25, 0.52], [659.25, 0.52], [783.99, 0.52]].forEach(([f, t]) => reed(f, t, t > 0.4 ? 0.6 : 0.18, 0.05));
    bell(0.54, 0.04);
  },
  /** Ville allumée : deux sonnettes montantes. */
  city() {
    bell(0, 0.035, 1567.98);
    bell(0.09, 0.045, 2093);
  },
  /** Enveloppe que l'on déchire. */
  tear() {
    [0, 0.05, 0.11, 0.16, 0.24].forEach((t, i) => rub(t, 0.09, 0.2 - i * 0.02, 2600 + i * 500, 5200, 0.9));
  },
  /** Timbre légendaire : une longue montée d'accordéon. */
  legend() {
    [523.25, 587.33, 659.25, 783.99, 880, 1046.5].forEach((f, i) => reed(f, i * 0.07, 0.16, 0.05));
    [523.25, 659.25, 783.99, 1046.5].forEach((f) => reed(f, 0.44, 0.8, 0.032));
    bell(0.46, 0.05, 2637);
  },
  /** Cire qui craque. */
  crack() {
    rub(0, 0.03, 0.5, 2400, 700, 2.4);
    rub(0.045, 0.05, 0.34, 1300, 420, 1.8);
    tone(210, 0, 0.09, 'triangle', 0.16, 90, 0.002);
    bell(0.12, 0.03);
  },
  /** Pièces sur le comptoir. */
  cash() {
    [0, 0.06, 0.13].forEach((t, i) => tone(3100 + i * 420, t, 0.13, 'triangle', 0.08, undefined, 0.002));
    bell(0.2, 0.03, 2637);
  },
};
