import { Check, Gift, ShieldCheck } from 'lucide-react';
import { sfx } from '../lib/audio';
import { L, locale } from '../lib/i18n';
import { todayKey } from '../lib/random';
import { addPacks } from '../lib/stamps';
import { addMiles, days, MAX_JOKERS, playedOn, streak, useStore, write } from '../lib/storage';

/** Flamme qui grandit avec la série de jours. */
export function Flame({ n, className = '' }: { n: number; className?: string }) {
  const s = n ? Math.min(1, 0.66 + n * 0.012) : 0.62;
  const cold = !n;
  return (
    <svg viewBox="0 0 60 72" className={className} role="img" aria-label={L(`Série de ${n} jours`, `${n}-day streak`)}>
      <g transform={`translate(30 70) scale(${s}) translate(-30 -70)`}>
        <g className={cold ? '' : 'es-flame'} stroke="#10243a" strokeWidth="2.400" strokeLinejoin="round">
          <path d="M30 3c4 12 20 20 20 40 0 15-9 26-20 26S10 58 10 43c0-9 4-14 7-20 2 5 4 7 7 8 0-11 2-20 6-28z" fill={cold ? '#c4d0dc' : n >= 30 ? '#5b3f96' : '#e4483a'} />
          <path d="M31 28c2 8 11 12 11 24 0 9-5 16-12 16s-12-6-12-15c0-6 3-9 5-13 1 3 3 5 5 5 0-7 1-12 3-17z" fill={cold ? '#dde8f1' : n >= 30 ? '#e98bb0' : '#ffc93c'} strokeWidth="1.600" />
          {n >= 7 && <path d="M30 48c1 4 5 6 5 12 0 4-2 7-5 7s-6-3-6-7 2-5 3-7c1 1 2 1 2 0 0-2 0-3 1-5z" fill="#fff" stroke="none" />}
        </g>
      </g>
    </svg>
  );
}
const GIFTS: Record<number, { name: string; give: () => void }> = {
  3: { name: L('150 miles et une pochette ordinaire', '150 miles and a plain packet'), give: () => (addMiles(150), addPacks('plain', 1)) },
  7: { name: L('250 miles et une pochette de collection', '250 miles and a collector’s packet'), give: () => (addMiles(250), addPacks('fine', 1)) },
  30: { name: L('1 000 miles et la pochette cachetée', '1,000 miles and the sealed packet'), give: () => (addMiles(1000), addPacks('royal', 1)) },
};
export function DaysPanel() {
  useStore();
  const d = days();
  const n = streak();
  const step = n ? ((n - 1) % 30) + 1 : 0;
  const now = new Date();
  const first = new Date(now.getFullYear(), now.getMonth(), 1);
  const lead = (first.getDay() + (L('fr', 'en') === 'fr' ? 6 : 0)) % 7;
  const size = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const names = Array.from({ length: 7 }, (_, i) => new Date(2024, 0, (L('fr', 'en') === 'fr' ? 1 : 7) + i).toLocaleDateString(locale(), { weekday: 'narrow' }));
  const open = (i: number) => {
    GIFTS[d.gifts[i]].give();
    write('days', { ...days(), gifts: days().gifts.filter((_, k) => k !== i) });
    sfx.cash();
  };
  const today = todayKey();
  return (
    <div className="es-sheet grid grid-cols-1 gap-6 p-5 md:grid-cols-[1fr_300px]" data-testid="days">
      <div>
        <div className="flex items-center gap-5"><Flame n={n} className="h-32 w-28 shrink-0" /><div><h2 className="text-4xl leading-none">{n ? L(`${n} ${n > 1 ? 'jours' : 'jour'} de suite`, `${n} ${n === 1 ? 'day' : 'days'} in a row`) : L('La flamme est éteinte', 'The flame is out')}</h2><p className="mt-2 text-lg text-ink-2">{playedOn(today) ? L('Aujourd’hui est compté. Reviens demain pour la garder allumée.', 'Today counts. Come back tomorrow to keep it burning.') : n ? L('Termine une partie aujourd’hui pour la garder allumée.', 'Finish one game today to keep it burning.') : L('Termine une partie pour l’allumer.', 'Finish one game to light it.')}</p></div></div>
        <div className="relative mb-12 mt-8 h-3 bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${(step / 30) * 100}%` }} />{[3, 7, 30].map((k) => <span key={k} className="absolute top-1/2 flex -translate-x-1/2 -translate-y-1/2 flex-col items-center" style={{ left: `${Math.min(96, (k / 30) * 100)}%` }}><span className={`flex h-9 w-9 items-center justify-center border-2 border-[#10243a] ${step >= k ? 'bg-[#ffc93c] text-[#10243a]' : 'bg-paper text-ink-2'}`}>{step >= k ? <Check className="h-5 w-5" /> : <Gift className="h-5 w-5" />}</span><span className="absolute top-10 whitespace-nowrap font-gauge text-sm">{k} {L('j', 'd')}</span></span>)}</div>
        {d.gifts.length > 0 ? <ul className="space-y-2">{d.gifts.map((g, i) => <li key={`${g}${i}`} className="flex items-center gap-3 bg-paper-2 p-3"><Gift className="h-7 w-7 shrink-0 text-stamp" /><span className="flex-1 leading-tight"><b>{L(`Cadeau des ${g} jours`, `${g}-day gift`)}</b><span className="block text-ink-2">{GIFTS[g].name}</span></span><button className="es-btn !px-4 !py-1.5" onClick={() => open(i)} data-testid="day-gift">{L('Ouvrir', 'Open')}</button></li>)}</ul> : <p className="text-lg">{L('Prochain cadeau :', 'Next gift:')} <b>{GIFTS[step < 3 ? 3 : step < 7 ? 7 : step < 30 ? 30 : 3].name}</b></p>}
        <p className="mt-4 flex items-start gap-2 text-ink-2"><ShieldCheck className="mt-0.5 h-5 w-5 shrink-0 text-stamp" /><span>{L(`${d.jokers} ${d.jokers > 1 ? 'jokers' : 'joker'} sur ${MAX_JOKERS}. Un joker rattrape tout seul un jour manqué, et tu en regagnes un tous les 7 jours de suite.`, `${d.jokers} of ${MAX_JOKERS} jokers. A joker makes up for a missed day by itself, and you earn one back every 7 days in a row.`)}</span></p>
      </div>
      <div>
        <p className="mb-2 text-center font-head text-2xl font-bold first-letter:uppercase">{now.toLocaleDateString(locale(), { month: 'long', year: 'numeric' })}</p>
        <ol className="grid grid-cols-7 gap-1 text-center">
          {names.map((x, i) => <li key={i} className="text-sm text-ink-2" aria-hidden>{x.toUpperCase()}</li>)}
          {Array.from({ length: lead }, (_, i) => <li key={`v${i}`} aria-hidden />)}
          {Array.from({ length: size }, (_, i) => { const k = `${today.slice(0, 8)}${String(i + 1).padStart(2, '0')}`; const on = playedOn(k); const joker = d.saved.includes(k); return <li key={k} title={on ? L('Joué', 'Played') : joker ? L('Rattrapé par un joker', 'Saved by a joker') : ''} className={`flex aspect-square items-center justify-center border-2 font-gauge text-sm ${on ? 'border-[#10243a] bg-stamp text-white' : joker ? 'border-stamp border-dashed' : k === today ? 'border-ink' : 'border-transparent bg-paper-2 text-ink-2'}`}>{i + 1}</li>; })}
        </ol>
      </div>
    </div>
  );
}
