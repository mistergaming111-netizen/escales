import { AnimatePresence, motion } from 'framer-motion';
import { ChevronDown, ChevronUp, Flag as FlagIcon, Timer } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Frame } from '../components/Frame';
import { WorldMap } from '../components/maps';
import { Flag, num, Postmark } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { pick, shuffle } from '../lib/random';
import { recordResult, statOf, unlock } from '../lib/storage';
import { byName, COUNTRIES, FAMOUS, fold, ZONES, type Country, type Zone } from '../lib/world';
import { rivals } from '../lib/questions';

/* ---------- Plus ou moins ---------- */
const metric = { pop: { name: L('Population', 'Population'), of: (c: Country) => c.pop, unit: L('habitants', 'people') }, area: { name: L('Superficie', 'Area'), of: (c: Country) => c.area, unit: 'km²' } };
type Metric = keyof typeof metric;
const other = (c: Country, m: Metric): Country => {
  const of = metric[m].of;
  // Écart d'au moins 8 % : sinon la question tient du hasard.
  return pick(COUNTRIES.filter((x) => x !== c && Math.max(of(x), of(c)) / Math.min(of(x), of(c)) > 1.08 && x.pop > 100_000));
};
export function HigherMode({ meta }: { meta: Mode }) {
  const [m, setM] = useState<Metric>('pop');
  const [a, setA] = useState(() => pick(FAMOUS));
  const [b, setB] = useState(() => other(a, 'pop'));
  const [n, setN] = useState(0);
  const [phase, setPhase] = useState<'ask' | 'yes' | 'over'>('ask');
  const [won, setWon] = useState<string[]>([]);
  const answer = (up: boolean) => {
    if (phase !== 'ask') return;
    const of = metric[m].of;
    if (of(b) > of(a) === up) {
      sfx.correct();
      setPhase('yes');
      setN(n + 1);
      setWon([...won, b.id]);
      if (n + 1 >= 10) unlock('higher10');
      if (n + 1 >= 20) unlock('higher20');
      window.setTimeout(() => {
        // La mesure change toutes les cinq bonnes réponses.
        const next: Metric = (n + 1) % 5 ? m : m === 'pop' ? 'area' : 'pop';
        setM(next);
        setA(b);
        setB(other(b, next));
        setPhase('ask');
      }, 1500);
    } else {
      sfx.wrong();
      setPhase('over');
      recordResult({ mode: 'higher', daily: false, won: n >= 5, points: n * 7, found: won.slice(0, 10), mark: n });
      window.setTimeout(() => (n >= 5 ? sfx.victory() : sfx.defeat()), 450);
    }
  };
  const again = () => {
    const c = pick(FAMOUS);
    setM('pop');
    setA(c);
    setB(other(c, 'pop'));
    setN(0);
    setWon([]);
    setPhase('ask');
    sfx.click();
  };
  const card = (c: Country, open: boolean, first: boolean) => (
    <motion.div key={c.id + String(first)} initial={{ opacity: 0, x: first ? 0 : 60 }} animate={{ opacity: 1, x: 0 }} className="es-stamp">
      <div className="flex min-h-[290px] flex-col items-center justify-center gap-3 p-4 text-center">
        <Flag id={c.id} className="h-24 w-32" />
        <h2 className="text-4xl leading-none">{c.name}</h2>
        {open ? <p className="font-gauge text-2xl font-bold" data-testid={first ? 'left' : 'right'}>{num(metric[m].of(c))} <span className="block font-sans text-lg font-normal text-ink-2">{metric[m].unit}</span></p> : (
          <div className="flex w-full max-w-xs flex-col gap-2">
            <button className="es-btn" onClick={() => answer(true)} data-testid="more"><ChevronUp className="h-5 w-5" /> {L('Plus', 'Higher')}</button>
            <button className="es-btn" onClick={() => answer(false)} data-testid="less"><ChevronDown className="h-5 w-5" /> {L('Moins', 'Lower')}</button>
          </div>
        )}
      </div>
    </motion.div>
  );
  return (
    <Frame meta={meta}>
      <div className="mb-4 flex items-center justify-between bg-paper px-4 py-2.5 text-ink"><p className="font-head text-3xl font-bold">{metric[m].name}</p><p className="text-lg">{L('Série', 'Streak')} <b className="font-gauge text-2xl" data-testid="streak">{n}</b> <span className="ml-3 text-ink-2">{L('Record', 'Best')} {Math.max(n, statOf('higher').best)}</span></p></div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">{card(a, true, true)}{card(b, phase !== 'ask', false)}</div>
      {phase === 'over' && <div className="mt-5 flex flex-wrap items-center justify-center gap-5 bg-paper p-5 text-ink" data-testid="over"><Postmark thunk top={L('Fin de série', 'End of streak')} main={String(n)} size={120} /><div><h2 className="text-4xl">{L(`${n} bonnes réponses`, `${n} correct answers`)}</h2><p className="mb-3 text-lg text-ink-2">{L(`+${n * 7} points`, `+${n * 7} points`)}</p><button className="es-btn" onClick={again} data-testid="again">{L('Recommencer', 'Start again')}</button></div></div>}
    </Frame>
  );
}

/* ---------- Tour du monde ---------- */
const TIME: Record<Zone | 'all', number> = { all: 720, eur: 240, afr: 300, asi: 270, nam: 180, sam: 90, oce: 150 };
export function TourMode({ meta }: { meta: Mode }) {
  const [zone, setZone] = useState<Zone | 'all'>('all');
  const [end, setEnd] = useState(0);
  const [left, setLeft] = useState(0);
  const [got, setGot] = useState<string[]>([]);
  const [q, setQ] = useState('');
  const [over, setOver] = useState(false);
  const [flash, setFlash] = useState('');
  const pool = useMemo(() => COUNTRIES.filter((c) => zone === 'all' || c.zone === zone), [zone]);
  const on = end > 0 && !over;
  const state = useRef(got);
  state.current = got;
  const start = () => {
    sfx.stamp();
    setGot([]);
    setOver(false);
    setLeft(TIME[zone]);
    setEnd(Date.now() + TIME[zone] * 1000);
  };
  const stop = () => {
    const n = state.current.length;
    setOver(true);
    const won = n >= pool.length * 0.3;
    if (n >= 50) unlock('tour50');
    if (n >= 100) unlock('tour100');
    if (n === 197) unlock('tour197');
    recordResult({ mode: 'tour', daily: false, won, points: n * 3, found: state.current, mark: n });
    if (won) sfx.victory();
    else sfx.defeat();
  };
  useEffect(() => {
    if (!on) return;
    const id = window.setInterval(() => {
      const s = Math.ceil((end - Date.now()) / 1000);
      setLeft(Math.max(0, s));
      if (s <= 10 && s > 0) sfx.tick();
      if (s <= 0) stop();
    }, 1000);
    return () => window.clearInterval(id);
  }, [on, end]); // eslint-disable-line react-hooks/exhaustive-deps
  /** « Niger » est aussi le début de « Nigeria » : dans ce cas on attend Entrée ou une pause. */
  const wait = useRef(0);
  const take = (text: string, sure: boolean) => {
    window.clearTimeout(wait.current);
    const c = byName(text);
    if (!c || !pool.includes(c)) return;
    if (state.current.includes(c.id)) return void (sure && (setQ(''), setFlash(L(`Déjà donné : ${c.name}`, `Already named: ${c.name}`))));
    const k = fold(text);
    const longer = !sure && pool.some((x) => x !== c && !state.current.includes(x.id) && x.both.some((n) => fold(n).startsWith(k)));
    if (longer) return void (wait.current = window.setTimeout(() => take(text, true), 900));
    const next = [...state.current, c.id];
    state.current = next;
    setGot(next);
    setQ('');
    setFlash(c.name);
    sfx.stamp();
    if (next.length === pool.length) stop();
  };
  const fill = useMemo(() => {
    const set = new Set(got);
    const ids = new Set(pool.map((c) => c.id));
    return (id: string) => (set.has(id) ? undefined : !ids.has(id) ? 'rgb(255 255 255 / .22)' : over ? '#ff9c80' : '#f4efe2');
  }, [got, pool, over]);
  const smallFill = useMemo(() => (id: string) => (got.includes(id) ? 'rgb(var(--sun))' : fill(id)), [got, fill]);
  return (
    <Frame meta={meta}>
      {!on && (
        <div className="mb-4 flex flex-wrap items-center gap-2 bg-paper p-4 text-ink">
          {[{ id: 'all' as const, name: L('Le monde entier', 'The whole world') }, ...ZONES].map((z) => <button key={z.id} onClick={() => (sfx.click(), setZone(z.id), setOver(false), setEnd(0), setGot([]))} aria-pressed={zone === z.id} className={`border-2 px-3 py-2 font-semibold ${zone === z.id ? 'border-ink bg-paper-3' : 'border-ink-3 hover:border-ink'}`}>{z.name}</button>)}
          <button className="es-btn ml-auto" onClick={start} data-testid="tour-start">{over ? L('Recommencer', 'Start again') : L(`Partir, ${Math.floor(TIME[zone] / 60)} min${TIME[zone] % 60 ? ` ${TIME[zone] % 60}` : ''}`, `Start, ${Math.floor(TIME[zone] / 60)} min${TIME[zone] % 60 ? ` ${TIME[zone] % 60}` : ''}`)}</button>
        </div>
      )}
      {on && (
        <div className="mb-4 flex flex-wrap items-center gap-3">
          <input className="es-input min-w-[200px] flex-1" value={q} autoFocus placeholder={L('Écris un pays, puis le suivant', 'Type a country, then the next')} aria-label={L('Nom du pays', 'Country name')} autoComplete="off" spellCheck={false} onChange={(e) => (setQ(e.target.value), take(e.target.value, false))} onKeyDown={(e) => e.key === 'Enter' && take(q, true)} data-testid="tour-input" />
          <p className="flex items-center gap-2 bg-paper px-4 py-3 font-gauge text-xl font-bold text-ink"><Timer className="h-5 w-5" /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}</p>
          <button className="es-onsea" onClick={stop} data-testid="tour-stop"><FlagIcon className="h-4 w-4" /> {L('J’arrête là', 'I’ll stop here')}</button>
        </div>
      )}
      <p className="mb-2 flex justify-between text-lg font-semibold text-white"><span data-testid="tour-count">{got.length}/{pool.length}</span><AnimatePresence mode="popLayout"><motion.span key={flash + got.length} initial={{ y: 10, opacity: 0 }} animate={{ y: 0, opacity: 1 }}>{on && flash}</motion.span></AnimatePresence></p>
      <WorldMap fill={fill} smallFill={smallFill} className="h-[56vh] min-h-[300px]" />
      {over && (
        <div className="mt-5 bg-paper p-5 text-ink" data-testid="over">
          <div className="flex flex-wrap items-center gap-5"><Postmark thunk top={L('Tour du monde', 'World tour')} main={`${got.length}/${pool.length}`} size={130} /><div><h2 className="text-4xl">{L(`${got.length} pays nommés`, `${got.length} countries named`)}</h2><p className="text-lg text-ink-2">{L(`+${got.length * 3} points. Record : ${statOf('tour').best}.`, `+${got.length * 3} points. Best: ${statOf('tour').best}.`)}</p></div></div>
          {got.length < pool.length && <details className="mt-3"><summary className="cursor-pointer font-semibold">{L(`Voir les ${pool.length - got.length} pays manqués`, `See the ${pool.length - got.length} countries you missed`)}</summary><p className="mt-2 text-ink-2">{pool.filter((c) => !got.includes(c.id)).map((c) => c.name).join(', ')}.</p></details>}
        </div>
      )}
    </Frame>
  );
}

/* ---------- Duel ---------- */
const make = (last: string) => {
  const c = pick(FAMOUS.filter((x) => x.id !== last));
  return { c, options: shuffle([c, ...rivals(c, FAMOUS, Math.random)]) };
};
export function DuelMode({ meta }: { meta: Mode }) {
  const [on, setOn] = useState(false);
  const [q, setQ] = useState(() => make(''));
  const [pts, setPts] = useState([0, 0]);
  const [out, setOut] = useState([false, false]);
  const [hit, setHit] = useState<number | null>(null);
  const over = Math.max(...pts) >= 7;
  const next = () => window.setTimeout(() => (setQ((x) => make(x.c.id)), setOut([false, false]), setHit(null)), 1300);
  const tap = (p: number, id: string) => {
    if (!on || over || hit !== null || out[p]) return;
    if (id === q.c.id) {
      const n = pts.map((v, i) => v + (i === p ? 1 : 0));
      setPts(n);
      setHit(p);
      if (n[p] >= 7) {
        sfx.victory();
        recordResult({ mode: 'duel', daily: false, won: true, points: 40 });
        unlock('duel');
      } else {
        sfx.correct();
        next();
      }
    } else {
      sfx.wrong();
      const o = out.map((v, i) => v || i === p);
      setOut(o);
      if (o.every(Boolean)) {
        setHit(-1);
        next();
      }
    }
  };
  useEffect(() => {
    const f = (e: KeyboardEvent) => {
      const i = '1234'.indexOf(e.key);
      const j = '7890'.indexOf(e.key);
      if (i >= 0) tap(0, q.options[i].id);
      if (j >= 0) tap(1, q.options[j].id);
    };
    window.addEventListener('keydown', f);
    return () => window.removeEventListener('keydown', f);
  });
  const side = (p: number) => (
    <div className={`es-sheet p-4 ${p === 0 ? 'max-sm:rotate-180' : ''}`} data-testid={`player-${p}`}>
      <div className="mb-3 flex items-center justify-between"><h2 className="text-3xl">{L(`Joueur ${p + 1}`, `Player ${p + 1}`)}</h2><span className="font-gauge text-3xl font-bold">{pts[p]}</span></div>
      <div className="mb-3 flex gap-1">{Array.from({ length: 7 }, (_, i) => <span key={i} className={`h-2.5 flex-1 ${i < pts[p] ? 'bg-stamp' : 'bg-paper-3'}`} />)}</div>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-1">
        {q.options.map((o) => <button key={o.id} disabled={out[p] || !on || over} onPointerDown={() => tap(p, o.id)} data-id={o.id} className={`min-h-[52px] border-2 px-3 py-2 text-left text-lg font-semibold leading-tight ${hit !== null && o.id === q.c.id ? 'border-ok bg-ok text-white' : 'border-ink-3 hover:border-ink'} ${out[p] ? 'opacity-40' : ''}`}>{o.name}</button>)}
      </div>
    </div>
  );
  return (
    <Frame meta={meta}>
      <div className="grid grid-cols-1 items-center gap-4 sm:grid-cols-[1fr_auto_1fr]">
        {side(0)}
        <div className="flex flex-col items-center gap-4">
          {on ? <Flag id={q.c.id} className="h-32 w-[170px] sm:h-40 sm:w-[213px]" /> : <button className="es-btn !text-2xl" onClick={() => (sfx.stamp(), setOn(true))} data-testid="duel-start">{L('Commencer', 'Start')}</button>}
          {over && <div className="flex flex-col items-center gap-3 bg-paper p-4 text-ink"><Postmark thunk top={L('Vainqueur', 'Winner')} main={L(`Joueur ${pts[0] > pts[1] ? 1 : 2}`, `Player ${pts[0] > pts[1] ? 1 : 2}`)} size={130} /><button className="es-btn" onClick={() => (sfx.click(), setPts([0, 0]), setOut([false, false]), setHit(null), setQ(make('')))}>{L('Revanche', 'Rematch')}</button></div>}
        </div>
        {side(1)}
      </div>
    </Frame>
  );
}
