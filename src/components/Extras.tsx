import { motion } from 'framer-motion';
import { ChevronRight, Eye, EyeOff } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { sfx } from '../lib/audio';
import { goals } from '../lib/goals';
import { L } from '../lib/i18n';
import { decorOn, PRIZES, season, seasonDays, seasonReady, seasonState, takeSeason, type Season, type SeasonId } from '../lib/season';
import { useStore, write } from '../lib/storage';
import { spin, spinsLeft, WINDS } from '../lib/wheel';
import { Modal } from './ui';

type Go = (to: string) => void;
/** Accueil : ce qui est tout proche, la rose des vents du jour et l'escale de saison. */
export function Extras({ go }: { go: Go }) {
  useStore();
  const [rose, setRose] = useState(false);
  const list = goals().slice(0, 4);
  const left = spinsLeft();
  const s = season();
  return (
    <div className={`grid gap-4 ${s ? 'lg:grid-cols-[1.25fr_.8fr_1.25fr]' : 'md:grid-cols-[1.7fr_1fr]'}`}>
      <div className="es-sheet p-5" data-testid="goals">
        <h2 className="text-3xl leading-none">{L('Presque là', 'Almost there')}</h2>
        <ul className="mt-3 divide-y-2 divide-ink-3">{list.map((g) => <li key={g.text}><button onClick={() => (sfx.click(), g.to && go(g.to))} className="flex w-full items-center gap-3 py-2.5 text-left hover:bg-paper-2"><span className="flex-1"><span className="block text-lg font-semibold leading-tight">{g.text}</span><span className="mt-1.5 block h-2 bg-paper-3"><span className="block h-full bg-stamp" style={{ width: `${g.ratio * 100}%` }} /></span></span>{g.to && <ChevronRight className="h-5 w-5 shrink-0 text-ink-2" />}</button></li>)}</ul>
      </div>
      <button className="es-sheet group flex flex-col items-center justify-center p-5 text-center hover:bg-paper-2" onClick={() => (sfx.click(), setRose(true))} data-testid="rose-open">
        <span className="relative block h-40 w-40"><Rose className="h-full w-full" bare /><span className="absolute inset-0 transition-transform duration-700 group-hover:rotate-[135deg]"><Needle /></span></span>
        <span className="mt-3 font-head text-3xl font-extrabold leading-none">{L('Rose des vents', 'Compass rose')}</span>
        <span className={left ? 'mt-2 bg-stamp px-3 py-0.5 font-semibold text-white' : 'mt-2 text-ink-2'}>{left ? L('Un tour gratuit', 'One free spin') : L('Reviens demain', 'Come back tomorrow')}</span>
      </button>
      {s && <SeasonPanel s={s} />}
      <Modal open={rose} onClose={() => setRose(false)} title={L('Rose des vents', 'Compass rose')}><Spin /></Modal>
    </div>
  );
}

/* ---------- Rose des vents ---------- */
const TONES = ['#ffc93c', '#ffffff', '#f6c9b8', '#ffffff', '#c9dcf0', '#ffffff', '#cfe8c8', '#ffffff'];
function Rose({ className = '', bare }: { className?: string; bare?: boolean }) {
  const p = (a: number, r: number) => `${(150 + Math.sin((a * Math.PI) / 180) * r).toFixed(1)} ${(150 - Math.cos((a * Math.PI) / 180) * r).toFixed(1)}`;
  return (
    <svg viewBox="0 0 300 300" className={className} aria-hidden>
      <circle cx="150" cy="150" r="146" fill="#10243a" />
      {WINDS.map((_, i) => <path key={i} d={`M150 150L${p(i * 45 - 22.5, 140)}A140 140 0 0 1 ${p(i * 45 + 22.5, 140)}Z`} fill={TONES[i]} stroke="#10243a" strokeWidth="2.500" />)}
      {Array.from({ length: 72 }, (_, i) => <path key={i} d={`M${p(i * 5, 146)}L${p(i * 5, i % 9 ? 142 : 138)}`} stroke={i % 9 ? '#fff' : '#ffc93c'} strokeWidth="1.500" />)}
      {[45, 135, 225, 315, 0, 90, 180, 270].map((a, i) => { const r = i < 4 ? 62 : 86; return <g key={a} stroke="#10243a" strokeWidth="1.600" strokeLinejoin="round"><path d={`M150 150L${p(a - 45, 18)}L${p(a, r)}Z`} fill={i < 4 ? '#5c86ad' : '#d63020'} /><path d={`M150 150L${p(a + 45, 18)}L${p(a, r)}Z`} fill={i < 4 ? '#dbe7f2' : '#fff'} /></g>; })}
      {!bare && WINDS.map((w, i) => <text key={`t${i}`} x="150" y="39" textAnchor="middle" transform={`rotate(${i * 45} 150 150)`} fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="22" fill="#10243a">{w.short}</text>)}
    </svg>
  );
}
const Needle = () => <svg viewBox="0 0 300 300" className="h-full w-full" aria-hidden><path d="M150 46l13 104h-26z" fill="#10243a" stroke="#fff" strokeWidth="2.500" strokeLinejoin="round" /><path d="M150 236l13-86h-26z" fill="#fff" stroke="#10243a" strokeWidth="2.500" strokeLinejoin="round" /><circle cx="150" cy="150" r="11" fill="#ffc93c" stroke="#10243a" strokeWidth="3" /></svg>;
function Spin() {
  useStore();
  const [turn, setTurn] = useState(0);
  const [won, setWon] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const left = spinsLeft();
  useEffect(() => {
    if (!busy) return;
    let gap = 60;
    let t = 0;
    const click = () => { sfx.tick(); gap *= 1.11; if (gap < 560) t = window.setTimeout(click, gap); };
    click();
    return () => window.clearTimeout(t);
  }, [busy]);
  const go = () => {
    const i = spin();
    if (i === null) return;
    setWon(null);
    setBusy(true);
    setTurn((x) => Math.floor(x / 360) * 360 + 360 * 6 + i * 45 + (Math.random() - 0.5) * 30);
    window.setTimeout(() => { setBusy(false); setWon(i); (WINDS[i].w <= 7 ? sfx.legend : sfx.cash)(); }, 4300);
  };
  const sum = WINDS.reduce((n, w) => n + w.w, 0);
  return (
    <div className="text-center">
      <div className="relative mx-auto aspect-square w-full max-w-[340px]"><Rose className="h-full w-full" /><motion.div className="absolute inset-0" animate={{ rotate: turn }} transition={{ duration: 4.2, ease: [0.12, 0.72, 0.12, 1] }}><Needle /></motion.div></div>
      <p className="mt-4 min-h-[64px] text-lg" aria-live="polite" data-testid="rose-won">{won !== null ? <>{L('Tu gagnes :', 'You win:')} <b className="block font-head text-3xl leading-tight">{WINDS[won].name}</b></> : busy ? L('L’aiguille tourne…', 'The needle is spinning…') : left ? L('Un tour gratuit chaque jour.', 'One free spin every day.') : L('L’aiguille est au repos jusqu’à demain.', 'The needle rests until tomorrow.')}</p>
      <button className="es-btn mt-1 !px-10" disabled={!left || busy} onClick={go} data-testid="rose-spin">{L('Lancer l’aiguille', 'Spin the needle')}</button>
      <details className="mt-5 text-ink-2"><summary className="cursor-pointer font-semibold">{L('Chances de chaque lot', 'Odds of each prize')}</summary><ul className="mx-auto mt-2 max-w-sm text-left">{WINDS.map((w, i) => <li key={i} className="flex justify-between gap-4 py-0.5"><span>{w.name}</span><span className="font-gauge">{Math.round((w.w / sum) * 100)}{L(' %', '%')}</span></li>)}</ul></details>
    </div>
  );
}

/* ---------- Escale de saison ---------- */
/** Affiche de voyage de la destination du moment. */
function Poster({ id }: { id: SeasonId }) {
  const fir = (x: number, y: number, k: number) => <path key={`${x}${y}`} transform={`translate(${x} ${y}) scale(${k})`} d="M0-34 10-18H5l9 13H7L17 8H3v8h-6V8h-14l10-13h-7l9-13h-5z" fill="#0c2a3a" />;
  return (
    <svg viewBox="0 0 400 130" preserveAspectRatio="xMidYMid slice" className="block h-28 w-full border-b-2 border-[#10243a]" aria-hidden>
      {id === 'winter' && <><path d="M0 0h400v130H0z" fill="#10204a" />{[[30, 18], [88, 34], [150, 12], [228, 26], [296, 14], [362, 36], [334, 60]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="1.600" fill="#fff" />)}<path d="M0 62C60 10 120 74 190 32s130 34 210-16v30c-70 44-140-4-206 32S70 60 0 98z" fill="#38c69a" opacity=".8" /><path d="M0 84c70-34 120 12 190-18s140 22 210-18v14c-80 38-140 0-206 26S70 86 0 108z" fill="#7a6fe0" opacity=".65" /><path d="M0 112c80-26 150-6 220-12s120-14 180-2v32H0z" fill="#eef6ff" />{fir(34, 100, 0.9)}{fir(62, 106, 0.65)}{fir(330, 98, 1)}{fir(366, 104, 0.7)}<path d="M196 100l20-18 22 18v14h-42z" fill="#c22a1c" stroke="#10243a" strokeWidth="2" /><path d="M190 102l26-24 28 24" fill="none" stroke="#fff" strokeWidth="5" /><path d="M212 102h10v12h-10z" fill="#ffc93c" /></>}
      {id === 'spring' && <><path d="M0 0h400v130H0z" fill="#ffd3df" /><circle cx="292" cy="54" r="32" fill="#fff4ea" /><path d="M150 130 236 54l22 20 16-12 90 68z" fill="#9db4d8" /><path d="m214 74 22-20 22 20-10 3-8-6-10 8z" fill="#fff" /><path d="M0 116h400v14H0z" fill="#5f9b6a" /><g fill="#d6382c" stroke="#10243a" strokeWidth="2"><path d="M66 44q44 10 88 0l4 10q-48 9-96 0z" /><path d="M76 66h68v7H76zM80 55h9v62h-9zM131 55h9v62h-9z" /></g><path d="M400 0v44q-26-8-40-26-18 2-30-18z" fill="#f2799b" />{[[20, 20], [190, 24], [338, 40], [372, 62], [250, 96], [36, 74], [180, 92]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="4" fill="#f2799b" />)}</>}
      {id === 'summer' && <><path d="M0 0h400v130H0z" fill="#ffd27a" /><circle cx="120" cy="66" r="28" fill="#ff7f50" /><path d="M0 70h400v60H0z" fill="#17a2b8" /><path d="M0 84q50-8 100 0t100 0 100 0 100 0M0 98q50-8 100 0t100 0 100 0 100 0" fill="none" stroke="#fff" strokeOpacity=".6" strokeWidth="3" /><path d="M210 130q60-38 190-28v28z" fill="#ffeabf" /><path d="M320 108q-14-40 2-72" fill="none" stroke="#8a5a2b" strokeWidth="8" /><g fill="#2f8f4e" stroke="#10243a" strokeWidth="1.500"><path d="M322 38q-34-26-62 4 34-12 62-4zM322 38q34-26 62 4-34-12-62-4zM322 38q-20-34-50-24 30 4 50 24zM322 38q20-34 50-24-30 4-50 24z" /></g><path d="M52 78h52l-10 14H62z" fill="#c22a1c" /><path d="M78 74V34l24 38z" fill="#fff" /></>}
      {id === 'dead' && <><path d="M0 0h400v130H0z" fill="#5b2a86" /><path d="M0 8h400" stroke="#fff" strokeWidth="2" />{['#e0457b', '#ffb02e', '#18a08b', '#f2654a', '#3f7fd6', '#ffb02e', '#e0457b', '#18a08b'].map((c, i) => <path key={i} transform={`translate(${i * 50} 8)`} fillRule="evenodd" d="M3 0h44v34l-7-6-7 6-8-6-8 6-7-6-7 6zM25 8l6 6-6 6-6-6zM11 9h5v5h-5zM34 9h5v5h-5z" fill={c} />)}<g transform="translate(200 90)" stroke="#10243a" strokeWidth="2"><path d="M-26-10c0-34 52-34 52 0 0 12-6 14-8 18v14h-36V8c-2-4-8-6-8-18z" fill="#fff" /><circle cx="-10" cy="-8" r="7" fill="#e0457b" /><circle cx="10" cy="-8" r="7" fill="#e0457b" /><path d="m0 0 4 7h-8z" fill="#10243a" /><path d="M-12 14h24M-6 10v10M0 10v10M6 10v10" /></g>{[40, 78, 116, 284, 322, 360].map((x, i) => <g key={x} transform={`translate(${x} ${108 - (i % 2) * 8})`}>{[0, 45, 90, 135].map((a) => <ellipse key={a} rx="15" ry="6" transform={`rotate(${a})`} fill="#ff9a2e" />)}<circle r="5" fill="#d8540f" /></g>)}</>}
    </svg>
  );
}
export function Token({ id, className = '' }: { id: SeasonId; className?: string }) {
  return (
    <svg viewBox="0 0 48 48" className={className} aria-hidden stroke="#10243a" strokeWidth="2.400" strokeLinejoin="round" strokeLinecap="round">
      {id === 'winter' && <><path d="M18 8q6-8 12 0" fill="none" /><circle cx="24" cy="26" r="17" fill="#ffc93c" /><path d="M7 24h34M24 30v11" fill="none" /><circle cx="24" cy="30" r="4" fill="#10243a" /></>}
      {id === 'spring' && <>{[0, 72, 144, 216, 288].map((a) => <path key={a} transform={`rotate(${a} 24 24)`} d="M24 23q-11-9-5-19l5 4 5-4q6 10-5 19z" fill="#f79ab5" />)}<circle cx="24" cy="24" r="4" fill="#ffc93c" /></>}
      {id === 'summer' && <><circle cx="24" cy="24" r="19" fill="#7a4a24" /><path d="M7 19q17-13 34 0-4 14-17 14T7 19z" fill="#fff" /><path d="M13 20q11-7 22 0-4 8-11 8t-11-8z" fill="#d9f1f5" /></>}
      {id === 'dead' && <><path d="M6 21C6 0 42 0 42 21c0 8-4 9-6 12v9H12v-9c-2-3-6-4-6-12z" fill="#fff" /><circle cx="17" cy="22" r="5" fill="#e0457b" /><circle cx="31" cy="22" r="5" fill="#18a08b" /><path d="m24 26 3 5h-6zM18 36h12" fill="#10243a" /></>}
    </svg>
  );
}
function SeasonPanel({ s }: { s: Season }) {
  const x = seasonState(s);
  const next = PRIZES[x.taken];
  const [got, setGot] = useState<string | null>(null);
  const on = decorOn();
  const days = seasonDays(s);
  return (
    <div className="es-sheet flex flex-col" data-testid="season">
      <Poster id={s.id} />
      <div className="flex flex-1 flex-col p-5 pt-4">
        <div className="flex items-start justify-between gap-3"><h2 className="text-3xl leading-none">{s.name}</h2><button className="-mr-2 -mt-1.5 shrink-0 p-2 text-ink-2 hover:text-ink" onClick={() => write('decor', !on)} aria-label={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} title={on ? L('Cacher le décor', 'Hide the decorations') : L('Afficher le décor', 'Show the decorations')} data-testid="decor">{on ? <Eye className="h-5 w-5" /> : <EyeOff className="h-5 w-5" />}</button></div>
        <p className="mt-1.5 text-ink-2">{s.text}</p>
        <div className="mt-3 flex items-center gap-3"><Token id={s.id} className="h-11 w-11 shrink-0" /><div className="flex-1"><p className="text-lg font-semibold"><span className="font-gauge text-2xl font-bold" data-testid="tokens">{x.n}</span> {x.n > 1 ? s.many : s.one}</p><div className="relative mt-1.5 h-3 bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${Math.min(100, (x.n / 70) * 100)}%` }} />{PRIZES.map((p, i) => <span key={p.at} title={p.name} className={`absolute top-1/2 h-4 w-4 -translate-x-1/2 -translate-y-1/2 rotate-45 border-2 border-[#10243a] ${i < x.taken ? 'bg-[#ffc93c]' : 'bg-white'}`} style={{ left: `${Math.min(97, (p.at / 70) * 100)}%` }} />)}</div></div></div>
        <div className="mt-4 flex-1" />
        {seasonReady() > 0 ? <button className="es-btn w-full" onClick={() => { const g = takeSeason(); if (g) (setGot(g), sfx.legend()); }} data-testid="season-take">{L('Ouvrir le cadeau', 'Open the gift')}</button> : <p>{got ? <b>{L('Reçu :', 'Received:')} {got}. </b> : next ? <>{L(`À ${next.at} :`, `At ${next.at}:`)} <b>{next.name}</b>. </> : L('Tous les cadeaux sont ouverts. ', 'Every gift is open. ')}{L(`Encore ${days} ${days > 1 ? 'jours' : 'jour'}.`, `${days} ${days > 1 ? 'days' : 'day'} left.`)}</p>}
      </div>
    </div>
  );
}
/** Ce qui tombe du ciel pendant l'escale de saison. */
export function SeasonDecor() {
  useStore();
  const s = season();
  const bits = useMemo(() => Array.from({ length: 18 }, (_, i) => ({ x: (i * 37.7) % 100, d: 11 + ((i * 53) % 90) / 9, w: -((i * 71) % 200) / 10, k: 0.5 + ((i * 29) % 60) / 60 })), []);
  if (!s || !decorOn()) return null;
  const bit = { winter: <svg viewBox="0 0 20 20" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round"><path d="M10 2v16M3 6l14 8M17 6 3 14" /></svg>, spring: <svg viewBox="0 0 20 20"><path d="M10 18Q0 10 6 2l4 3 4-3q6 8-4 16z" fill="#ffc2d4" /></svg>, summer: <svg viewBox="0 0 20 20"><path d="M2 12q8-14 16-4-8-2-16 4z" fill="#7fd08a" /></svg>, dead: <svg viewBox="0 0 20 20"><path d="M10 18Q2 10 7 2q9 4 3 16z" fill="#ff9a2e" /></svg> }[s.id];
  return <div className="es-decor pointer-events-none fixed inset-0 z-0 overflow-hidden opacity-70" aria-hidden data-testid="season-decor">{bits.map((b, i) => <span key={i} className="es-fall" style={{ left: `${b.x}%`, animationDuration: `${b.d}s`, animationDelay: `${b.w}s`, width: 17 * b.k, height: 17 * b.k }}>{bit}</span>)}</div>;
}
