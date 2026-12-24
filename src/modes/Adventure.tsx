import { Coins, Compass, Copy, Glasses, Heart, HeartCrack, Share2, Tent, type LucideIcon } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { Frame } from '../components/Frame';
import { arc, WorldMap } from '../components/maps';
import { Question } from '../components/Question';
import { clock, Flag, num, Postmark } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { BONUS, breakSeal, close, conquered, sealNeeds, seals, shut } from '../lib/conquest';
import { L } from '../lib/i18n';
import { ask, byGap, kindsFor, mixed, type Ask, type Kind } from '../lib/questions';
import { formatDate, hashString, mulberry32, pick, shuffle, todayKey } from '../lib/random';
import { addMiles, read, recordResult, statOf, unlock, useStore, write } from '../lib/storage';
import { BY_ID, COUNTRIES, distance, FAMOUS, links, MAP_PATHS, project, ZONES, type Zone } from '../lib/world';

type Go = (to: string) => void;
const Lives = ({ n, max }: { n: number; max: number }) => (
  <span className="flex gap-1" role="img" aria-label={L(`${n} vies`, `${n} lives`)}>{Array.from({ length: Math.max(n, max) }, (_, i) => (i < n ? <Heart key={i} className="h-7 w-7 fill-[#d63020] text-[#10243a]" /> : <HeartCrack key={i} className="h-7 w-7 text-ink-3" />))}</span>
);

/* ---------- Sceaux des continents ---------- */
const HITS = 12;
const BOX: Record<Zone, [number, number, number, number]> = { eur: [-24, 34, 45, 71], afr: [-20, -36, 53, 38], asi: [30, -11, 148, 56], nam: [-150, 7, -52, 72], sam: [-83, -56, -33, 13], oce: [110, -48, 180, 2] };
/** Cire rouge qui se brise par éclats et laisse voir une médaille d'or. */
export function Seal({ zone, hits, className = '' }: { zone: Zone; hits: number; className?: string }) {
  const [a, b, c, d] = BOX[zone];
  const pts = [[a, b], [c, b], [a, d], [c, d], [(a + c) / 2, b], [(a + c) / 2, d]].map(([x, y]) => project(x, y));
  const [x0, x1, y0, y1] = [Math.min(...pts.map((p) => p[0])), Math.max(...pts.map((p) => p[0])), Math.min(...pts.map((p) => p[1])), Math.max(...pts.map((p) => p[1]))];
  const k = 62 / Math.max(x1 - x0, y1 - y0);
  const uid = `seal-${zone}`;
  const land = <g transform={`translate(${50 - ((x0 + x1) / 2) * k} ${50 - ((y0 + y1) / 2) * k}) scale(${k})`}>{MAP_PATHS.map((p, i) => p.id && BY_ID[p.id].zone === zone && <path key={i} d={p.d} />)}</g>;
  const order = shuffle(Array.from({ length: HITS }, (_, i) => i), mulberry32(hashString(zone)));
  const left = order.slice(hits);
  const spike = (i: number, r: number) => {
    const t = (i / HITS) * 2 * Math.PI + (r > 20 && r < 44 ? (i % 2 ? 0.14 : -0.14) : 0);
    return `${(50 + r * Math.cos(t)).toFixed(2)} ${(50 + r * Math.sin(t)).toFixed(2)}`;
  };
  const wedge = (i: number) => `M50 50L${spike(i, 28)}L${spike(i, 62)}L${spike(i + 1, 62)}L${spike(i + 1, 28)}Z`;
  const blob = `M${Array.from({ length: 40 }, (_, i) => { const t = (i / 40) * 2 * Math.PI; const r = 46 + 2.600 * Math.sin(i * 1.900) + 1.400 * Math.cos(i * 3.300); return `${(50 + r * Math.cos(t)).toFixed(1)} ${(50 + r * Math.sin(t)).toFixed(1)}`; }).join('L')}Z`;
  return (
    <svg viewBox="0 0 100 100" className={className} aria-hidden>
      <defs><clipPath id={uid}>{left.map((i) => <path key={i} d={wedge(i)} />)}</clipPath><clipPath id={`${uid}-c`}><circle cx="50" cy="50" r="34" /></clipPath></defs>
      <circle cx="50" cy="50" r="42" fill="#ffc93c" stroke="#10243a" strokeWidth="1.600" /><circle cx="50" cy="50" r="36" fill="#e8a81f" stroke="#10243a" strokeWidth=".8" />
      <g clipPath={`url(#${uid}-c)`} fill="#fff1b8" stroke="#8a5a08" strokeWidth=".4">{land}</g>
      <g clipPath={`url(#${uid})`}>
        <path d={blob} fill="#c22a1c" stroke="#10243a" strokeWidth="1.600" strokeLinejoin="round" />
        <circle cx="50" cy="50" r="37" fill="#a81f14" stroke="#e35a48" strokeWidth="1" />
        <g clipPath={`url(#${uid}-c)`} fill="#d8402f" stroke="#7a120b" strokeWidth=".4">{land}</g>
        {hits > 0 && left.map((i) => <path key={i} d={`M50 50L${spike(i, 28)}L${spike(i, 62)}`} fill="none" stroke="#10243a" strokeWidth=".9" />)}
      </g>
    </svg>
  );
}

const PLAN: { kinds: Kind[]; n: number; seconds?: number }[] = [
  { kinds: ['flagOf', 'spot', 'capOf', 'flag', 'shapeOf'], n: 4 },
  { kinds: ['cap', 'near', 'shape', 'cityOf', 'spot'], n: 4, seconds: 25 },
  { kinds: ['flag', 'money', 'city', 'cap', 'shapeOf'], n: 6, seconds: 16 },
];
function sealQuestions(z: Zone): Ask[] {
  const pool = COUNTRIES.filter((c) => c.zone === z);
  let left = shuffle(pool);
  return Array.from({ length: 15 }, (_, i) => {
    const step = PLAN[Math.floor(i / 5)];
    const kind = step.kinds[i % 5];
    const fits = (id: string) => kindsFor(id).includes(kind);
    const want = i < 5 ? left.find((c) => FAMOUS.includes(c) && fits(c.id)) : i > 9 ? left.find((c) => !FAMOUS.includes(c) && fits(c.id)) : undefined;
    const c = want ?? left.find((x) => fits(x.id)) ?? pool.find((x) => fits(x.id))!;
    left = left.filter((x) => x !== c);
    if (!left.length) left = shuffle(pool);
    return ask(kind, c.id, Math.random, step.n, i > 4);
  });
}
export function SealMode({ meta, go }: { meta: Mode; go: Go }) {
  useStore(5000);
  const [zone, setZone] = useState<Zone | null>(null);
  const done = seals();
  if (zone) return <Frame meta={meta}><SealFight key={zone} zone={zone} onClose={() => setZone(null)} /></Frame>;
  return (
    <Frame meta={meta}>
      <ul className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {ZONES.map((z) => {
          const [a, need, wait] = [conquered(z.id), sealNeeds(z.id), shut(`seal:${z.id}`)];
          return (
            <li key={z.id} className="es-sheet flex flex-col items-center p-5 text-center" data-testid={`seal-${z.id}`}>
              <Seal zone={z.id} hits={done[z.id] ? HITS : 0} className="h-40 w-40" />
              <h2 className="mt-3 text-3xl leading-none">{z.name}</h2>
              <p className="mb-4 mt-2 flex-1 text-ink-2">{BONUS[z.id]}</p>
              {done[z.id] ? <p className="w-full bg-ok py-2 font-semibold text-white">{L(`Brisé le ${formatDate(done[z.id]!)}`, `Broken on ${formatDate(done[z.id]!)}`)}</p> : a < need ? <><div className="h-2.5 w-full bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${(a / need) * 100}%` }} /></div><p className="mt-1.5 text-ink-2">{L(`${a} pays conquis sur ${need} nécessaires`, `${a} of the ${need} countries needed`)}</p></> : <button className="es-btn w-full" disabled={wait > 0} onClick={() => (sfx.crack(), setZone(z.id))} data-testid="seal-start">{wait ? L(`Reviens dans ${clock(wait)}`, `Back in ${clock(wait)}`) : L('Attaquer le sceau', 'Challenge the seal')}</button>}
            </li>
          );
        })}
      </ul>
      <p className="mt-6 text-center text-lg text-white">{L('Pour attaquer un sceau, il faut avoir conquis 40 % du continent.', 'To challenge a seal, you must have conquered 40% of the continent.')} <button className="font-semibold underline underline-offset-4" onClick={() => go('conquete')}>{L('Aller à la conquête', 'Go to the conquest')}</button></p>
    </Frame>
  );
}
function SealFight({ zone, onClose }: { zone: Zone; onClose: () => void }) {
  const [qs] = useState(() => sealQuestions(zone));
  const [marks, setMarks] = useState<boolean[]>([]);
  /** Réponse donnée, correction encore à l'écran. */
  const [live, setLive] = useState<boolean | null>(null);
  const seen = live === null ? marks : [...marks, live];
  const hits = seen.filter(Boolean).length;
  const lives = 3 - seen.filter((m) => !m).length;
  const [end, setEnd] = useState<boolean | null>(null);
  const i = marks.length;
  const next = (ok: boolean) => {
    const m = [...marks, ok];
    setMarks(m);
    setLive(null);
    if (hits < HITS && lives > 0) return;
    const won = hits >= HITS;
    const found = qs.filter((q, k) => m[k] && q.kind !== 'near' && q.kind !== 'closest').map((q) => q.of);
    recordResult({ mode: 'boss', daily: false, won, points: hits * 10, found, mark: hits });
    if (won) (breakSeal(zone), sfx.victory());
    else (close(`seal:${zone}`), sfx.defeat());
    setEnd(won);
  };
  const name = ZONES.find((z) => z.id === zone)!.name;
  return (
    <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-[260px_1fr]">
      <div className="es-sheet flex items-center gap-4 p-4 md:flex-col md:p-5 md:text-center" data-testid="seal-state">
        <Seal zone={zone} hits={end ? HITS : hits} className="h-24 w-24 shrink-0 md:h-52 md:w-52" />
        <div className="flex flex-col gap-2 md:items-center"><h2 className="text-3xl leading-none">{name}</h2><Lives n={lives} max={3} /><p className="font-gauge">{hits}/{HITS}</p></div>
      </div>
      <div className="es-sheet p-5 sm:p-6">
        {end === null ? (
          <Question key={i} q={qs[i]} seconds={PLAN[Math.floor(i / 5)].seconds} instant={(ok) => { setLive(ok); if (ok) window.setTimeout(() => sfx.crack(), 260); }} onDone={next} />
        ) : (
          <div className="flex flex-col items-center text-center" data-testid="seal-end">
            <Postmark thunk top={end ? L('Sceau brisé', 'Seal broken') : L('Le sceau tient', 'The seal holds')} main={name} bottom={formatDate(todayKey())} size={180} color={end ? undefined : 'rgb(var(--ink-2))'} />
            <h3 className="mt-3 text-4xl">{end ? L('Le continent te reconnaît', 'The continent knows your name') : L(`Il manquait ${HITS - hits} ${HITS - hits > 1 ? 'éclats' : 'éclat'}`, `${HITS - hits} ${HITS - hits > 1 ? 'cracks' : 'crack'} short`)}</h3>
            <p className="mt-2 max-w-md text-lg text-ink-2">{end ? <>{BONUS[zone]} {L('Tu gagnes aussi 300 miles et une pochette de collection.', 'You also earn 300 miles and a collector’s packet.')}</> : L('La cire a besoin de quelques minutes pour durcir. Tu pourras revenir juste après.', 'The wax needs a few minutes to set. You can come back right after.')}</p>
            <button className="es-btn mt-5" onClick={onClose} autoFocus data-testid="seal-close">{L('Retour aux sceaux', 'Back to the seals')}</button>
          </div>
        )}
      </div>
    </div>
  );
}

/* ---------- Expédition ---------- */
type Loot = 'life' | 'compass' | 'glass' | 'miles';
interface Path {
  id: string;
  kind: Kind;
  hard: number;
  loot: Loot | null;
}
interface Trek {
  at: string;
  path: string[];
  marks: boolean[];
  lives: number;
  bag: { compass: number; glass: number };
  points: number;
  km: number;
  paths: Path[];
  /** Choix fait, question en cours. */
  on: Path | null;
  camp: Loot[] | null;
  over: boolean;
}
const LOOT: Record<Loot, { name: string; note: string; icon: LucideIcon }> = {
  life: { name: L('Trousse de soins', 'First-aid kit'), note: L('Une vie de plus.', 'One more life.'), icon: Heart },
  compass: { name: L('Boussole', 'Compass'), note: L('Retire deux mauvaises réponses.', 'Removes two wrong answers.'), icon: Compass },
  glass: { name: L('Longue-vue', 'Spyglass'), note: L('Change la question posée.', 'Swaps the question for another.'), icon: Glasses },
  miles: { name: L('Coffre', 'Chest'), note: L('40 miles tout de suite.', '40 miles right away.'), icon: Coins },
};
const TOPIC: Partial<Record<Kind, string>> = { flag: L('Son drapeau', 'Its flag'), cap: L('Sa capitale', 'Its capital'), shape: L('Son contour', 'Its outline'), near: L('Un de ses voisins', 'One of its neighbours'), closest: L('La côte d’en face', 'The shore opposite'), city: L('Une de ses villes', 'One of its cities'), money: L('Sa monnaie', 'Its currency') };
const TOPICS = Object.keys(TOPIC) as Kind[];
const HARD = new Set<Kind>(['city', 'near', 'closest', 'money', 'shape']);
function fork(at: string, been: string[], step: number): Path[] {
  const fresh = (l: string[]) => [...new Set(l)].filter((x) => !been.includes(x));
  const close_ = shuffle(fresh(links(at))).slice(0, 3);
  const ids = [...close_, ...shuffle(fresh(byGap(at).slice(0, 25).map(([x]) => x)).filter((x) => !close_.includes(x)))].slice(0, 3);
  const taken = new Set<Kind>();
  return ids.map((id) => {
    const own = kindsFor(id).filter((k) => TOPICS.includes(k));
    const free = own.filter((k) => !taken.has(k) && (step > 3 || !HARD.has(k)));
    const kind = pick(free.length ? free : own);
    taken.add(kind);
    const hard = 1 + (FAMOUS.some((c) => c.id === id) ? 0 : 1) + (HARD.has(kind) ? 1 : 0);
    const loot = Math.random() < [0, 0.25, 0.55, 0.9][hard] ? pick<Loot>(['life', 'compass', 'compass', 'glass', 'glass', 'miles', 'miles']) : null;
    return { id, kind, hard, loot };
  });
}
const pay = (p: Path) => 6 + p.hard * 6;
const MAX_LIVES = 5;
function depart(): Trek {
  const at = pick(FAMOUS.filter((c) => links(c.id).length > 1)).id;
  return { at, path: [at], marks: [], lives: 3 + (seals().asi ? 1 : 0), bag: { compass: 1, glass: 1 }, points: 0, km: 0, paths: fork(at, [at], 0), on: null, camp: null, over: false };
}
const track = (ids: string[]) => ids.slice(1).map((id, i) => arc(ids[i], id, 24).map(([lo, la]) => project(lo, la)).map(([x, y], k, a) => `${k && Math.abs(x - a[k - 1][0]) < 400 ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('')).join('');

export function TrekMode({ meta }: { meta: Mode }) {
  useStore();
  const [t, setRaw] = useState<Trek | null>(() => read<Trek | null>('trek', null));
  const [hidden, setHidden] = useState<string[]>([]);
  const [swap, setSwap] = useState(0);
  const [answered, setAnswered] = useState(false);
  const best = statOf('trek').best;
  const set = (n: Trek | null) => (setRaw(n), write('trek', n && !n.over ? n : null));
  const step = t?.marks.length ?? 0;
  const q = useMemo(() => {
    if (!t?.on) return null;
    const kinds = kindsFor(t.on.id).filter((k) => TOPICS.includes(k) && k !== t.on!.kind);
    return ask(swap ? kinds[swap % kinds.length] : t.on.kind, t.on.id, Math.random, step < 6 ? 4 : 6, step > 2);
  }, [t?.on?.id, t?.on?.kind, swap]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useMemo(() => (id: string) => (t?.at === id ? '#ffc93c' : t?.path.includes(id) ? (t.marks[t.path.indexOf(id) - 1] === false ? '#e98b7d' : '#7cc576') : t?.paths.some((p) => p.id === id) && !t.on ? '#fff' : 'rgb(var(--sea-light))'), [t]);
  const dots = useMemo(() => (id: string) => (t && (t.path.includes(id) || t.paths.some((p) => p.id === id)) ? fill(id) : 'none'), [t, fill]);

  if (!t) {
    return (
      <Frame meta={meta}>
        <div className="es-sheet grid grid-cols-1 items-center gap-6 p-6 sm:grid-cols-[1fr_220px] sm:p-8">
          <div>
            <h2 className="text-4xl">{L('Prépare ton sac', 'Pack your bag')}</h2>
            <p className="mt-3 text-lg text-ink-2">{L(`Tu pars avec ${3 + (seals().asi ? 1 : 0)} vies, une boussole et une longue-vue. À chaque étape, choisis ta route : les plus dures rapportent plus et cachent souvent un objet.`, `You set off with ${3 + (seals().asi ? 1 : 0)} lives, a compass and a spyglass. At each stop, choose your road: the harder ones pay more and often hide an item.`)}</p>
            <button className="es-btn mt-6 !px-7 !text-2xl" onClick={() => (sfx.plane(), set(depart()))} data-testid="trek-start">{L('Partir', 'Set off')}</button>
          </div>
          <div className="flex justify-center"><Postmark top={L('Ton record', 'Your record')} main={best ? L(`${best} étapes`, `${best} stops`) : L('À écrire', 'Unwritten')} size={190} /></div>
        </div>
      </Frame>
    );
  }
  const go = (p: Path) => {
    sfx.paper();
    setHidden([]);
    setSwap(0);
    setAnswered(false);
    set({ ...t, on: p });
  };
  const arrive = (ok: boolean) => {
    const p = t.on!;
    const n: Trek = { ...t, at: p.id, path: [...t.path, p.id], marks: [...t.marks, ok], lives: t.lives - (ok ? 0 : 1), bag: { ...t.bag }, points: t.points + (ok ? pay(p) : 0), km: t.km + distance(BY_ID[t.at].cap, BY_ID[p.id].cap), on: null };
    if (ok && p.loot) take(n, p.loot);
    if (n.lives <= 0) {
      n.over = true;
      const stops = n.marks.filter(Boolean).length;
      recordResult({ mode: 'trek', daily: false, won: stops >= 10, points: n.points, found: n.path.slice(1).filter((_, i) => n.marks[i]), mark: stops });
      if (stops >= 10) unlock('trek10');
      if (stops >= 25) unlock('trek25');
      if (stops >= 10) sfx.victory();
      else sfx.defeat();
    } else {
      n.paths = fork(p.id, n.path, n.marks.length);
      if (n.marks.length % 5 === 0) n.camp = shuffle<Loot>(['life', 'compass', 'glass', 'miles']).slice(0, 3);
    }
    set(n);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };
  const good = t.marks.filter(Boolean).length;
  const line = track(t.path);
  const [cx, cy] = project(BY_ID[t.at].cap[1], BY_ID[t.at].cap[0]);
  return (
    <Frame meta={meta}>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3 bg-paper px-5 py-3 text-ink" data-testid="trek-state">
        <Lives n={t.lives} max={3} />
        <span className="text-lg"><b className="font-gauge text-xl">{good}</b> {L(good > 1 ? 'étapes' : 'étape', good === 1 ? 'stop' : 'stops')}</span>
        <span className="text-lg"><b className="font-gauge text-xl">{num(t.points)}</b> points</span>
        <span className="flex gap-4 text-lg">{(['compass', 'glass'] as const).map((k) => { const I = LOOT[k].icon; return <span key={k} className="flex items-center gap-1.5" title={`${LOOT[k].name}. ${LOOT[k].note}`}><I className="h-6 w-6 text-stamp" /><b className="font-gauge">{t.bag[k]}</b></span>; })}</span>
      </div>
      {t.over ? (
        <div data-testid="trek-end">
        <WorldMap className="mb-4 h-[34vh] min-h-[230px]" fill={fill} smallFill={dots} focus={[BY_ID[t.at].at[1], BY_ID[t.at].at[0], 1]}><path d={line} fill="none" stroke="#d63020" strokeWidth="3" vectorEffect="non-scaling-stroke" pointerEvents="none" /></WorldMap>
        <div className="es-stamp">
          <div className="flex flex-col items-center gap-6 p-5 text-center sm:flex-row sm:text-left">
            <Postmark thunk top={L('Fin de piste', 'End of the trail')} main={BY_ID[t.at].name} bottom={formatDate(todayKey())} size={180} />
            <div className="flex-1"><h2 className="text-5xl">{L(`${good} ${good > 1 ? 'étapes' : 'étape'}`, `${good} ${good === 1 ? 'stop' : 'stops'}`)}</h2><p className="mt-2 text-lg text-ink-2">{L(`${num(t.km)} km parcourus depuis ${BY_ID[t.path[0]].capital}.`, `${num(t.km)} km travelled from ${BY_ID[t.path[0]].capital}.`)} {good >= best && good > 0 ? L('C’est ton record.', 'That’s your record.') : L(`Ton record : ${best}.`, `Your record: ${best}.`)}</p><p className="mt-2 text-lg font-bold">{L(`+${num(t.points)} points et autant de miles`, `+${num(t.points)} points and as many miles`)}</p><button className="es-btn mt-4" onClick={() => (sfx.plane(), set(depart()))} data-testid="trek-again">{L('Repartir', 'Set off again')}</button></div>
          </div>
        </div>
        </div>
      ) : q && t.on ? (
        <div className="es-sheet mx-auto max-w-3xl p-5 sm:p-6">
          <Question key={q.of + q.kind + swap} q={q} step={L(`Étape ${step + 1}`, `Stop ${step + 1}`)} hidden={hidden} seconds={step >= 20 ? 14 : step >= 10 ? 22 : undefined} instant={() => setAnswered(true)} onDone={arrive} />
          {!answered && (
            <div className="mt-4 flex flex-wrap gap-2 border-t-2 border-ink-3 pt-4">
              <button className="es-btn2" disabled={!t.bag.compass || hidden.length > 0} onClick={() => { sfx.click(); setHidden(shuffle(q.options.filter((o) => o.id !== q.answer)).slice(0, 2).map((o) => o.id)); set({ ...t, bag: { ...t.bag, compass: t.bag.compass - 1 } }); }} data-testid="use-compass"><Compass className="h-5 w-5" /> {L('Boussole', 'Compass')} ({t.bag.compass})</button>
              <button className="es-btn2" disabled={!t.bag.glass} onClick={() => { sfx.click(); setHidden([]); setSwap(swap + 1); set({ ...t, bag: { ...t.bag, glass: t.bag.glass - 1 } }); }} data-testid="use-glass"><Glasses className="h-5 w-5" /> {L('Longue-vue', 'Spyglass')} ({t.bag.glass})</button>
            </div>
          )}
        </div>
      ) : (
        <>
          <WorldMap key={t.at} className="h-[34vh] min-h-[230px]" fill={fill} smallFill={dots} focus={[BY_ID[t.at].at[1], BY_ID[t.at].at[0], 3.400]}>
            <path d={line} fill="none" stroke="#d63020" strokeWidth="3" strokeDasharray="7 5" vectorEffect="non-scaling-stroke" pointerEvents="none" />
            <g style={{ transform: 'scale(var(--dot))', transformOrigin: `${cx}px ${cy}px`, pointerEvents: 'none' }}><circle cx={cx} cy={cy} r="6" fill="#d63020" stroke="#10243a" strokeWidth="2" /></g>
          </WorldMap>
          {t.camp ? (
            <div className="es-sheet mt-4 p-5" data-testid="camp">
              <h2 className="flex items-center gap-3 text-4xl"><Tent className="h-9 w-9 text-stamp" /> {L('Bivouac', 'Camp')}</h2>
              <p className="mt-1 text-lg text-ink-2">{L('Cinq étapes de plus. Choisis un objet avant de repartir.', 'Five more stops. Choose one item before you set off again.')}</p>
              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-3">{t.camp.map((k) => { const I = LOOT[k].icon; return <button key={k} onClick={() => { sfx.bell(); const n = { ...t, bag: { ...t.bag }, camp: null }; take(n, k); set(n); }} className="flex items-center gap-3 border-2 border-ink-3 p-4 text-left hover:border-ink" data-testid="camp-item"><I className="h-9 w-9 shrink-0 text-stamp" /><span><span className="block text-xl font-bold leading-tight">{LOOT[k].name}</span><span className="text-ink-2">{LOOT[k].note}</span></span></button>; })}</div>
            </div>
          ) : (
            <>
              <h2 className="mb-3 mt-5 text-3xl text-white">{L(`Départ : ${BY_ID[t.at].name}. Où aller ?`, `From ${BY_ID[t.at].name}, where to?`)}</h2>
              <ul className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                {t.paths.map((p) => { const I = p.loot && LOOT[p.loot].icon; return (
                  <li key={p.id}><button onClick={() => go(p)} className="es-sheet flex h-full w-full flex-col p-4 text-left hover:bg-paper-2" data-testid="fork">
                    <span className="font-head text-3xl font-extrabold leading-none">{BY_ID[p.id].name}</span>
                    <span className="mt-1.5 text-lg">{TOPIC[p.kind]}</span>
                    <span className="mt-auto flex items-center justify-between gap-2 pt-4"><span className="flex items-center gap-1.5" role="img" aria-label={L(`Difficulté ${p.hard} sur 3`, `Difficulty ${p.hard} of 3`)}>{[1, 2, 3].map((k) => <svg key={k} viewBox="0 0 20 18" className="h-5 w-[22px]"><path d="M1 17 10 1l9 16z" fill={k <= p.hard ? 'rgb(var(--stamp))' : 'rgb(var(--paper-3))'} /></svg>)}</span><span className="font-gauge">+{pay(p)}</span></span>
                    {I && <span className="mt-2 flex items-center gap-2 border-t-2 border-ink-3 pt-2 font-semibold"><I className="h-5 w-5 text-stamp" /> {LOOT[p.loot!].name}</span>}
                  </button></li>
                ); })}
              </ul>
            </>
          )}
        </>
      )}
    </Frame>
  );
}
function take(t: Trek, k: Loot) {
  if (k === 'life') t.lives = Math.min(MAX_LIVES, t.lives + 1);
  else if (k === 'miles') addMiles(40);
  else t.bag[k]++;
}

/* ---------- Défi entre amis ---------- */
interface Card {
  seed: string;
  score: number;
  secs: number;
  marks: string;
}
/** Le lien ne contient que la graine des questions et le résultat : aucun nom. */
const encode = (c: Card) => `${c.seed}-${c.score}-${c.secs}-${c.marks}`;
export function decode(s: string | null): Card | null {
  const m = /^([a-z0-9]{4,8})-(\d{1,2})-(\d{1,4})-([01]{10})$/.exec(s ?? '');
  if (!m) return null;
  const score = [...m[4]].filter((x) => x === '1').length;
  return { seed: m[1], score, secs: Number(m[3]), marks: m[4] };
}
const mins = (s: number) => (s >= 60 ? `${Math.floor(s / 60)} min ${String(s % 60).padStart(2, '0')}` : `${s} s`);
const squares = (m: string) => [...m].map((x) => (x === '1' ? '🟩' : '🟥')).join('');
export function FriendMode({ meta, code, go }: { meta: Mode; code: string | null; go: Go }) {
  const [rival] = useState(() => decode(code));
  const [seed, setSeed] = useState(() => rival?.seed ?? newSeed());
  const [me, setMe] = useState<Card | null>(() => (rival ? (read<Record<string, Card>>('friends', {})[rival.seed] ?? null) : null));
  const [on, setOn] = useState(false);
  const [marks, setMarks] = useState('');
  const clockRef = useRef({ from: 0, sum: 0 });
  const qs = useMemo(() => mixed(mulberry32(hashString(`escales-ami-${seed}`))), [seed]);
  useEffect(() => void (clockRef.current.from = Date.now()), [marks, on]);
  const next = (ok: boolean) => {
    const m = marks + (ok ? '1' : '0');
    setMarks(m);
    if (m.length < qs.length) return;
    const score = [...m].filter((x) => x === '1').length;
    const card = { seed, score, secs: Math.min(9999, Math.round(clockRef.current.sum / 1000)), marks: m };
    write('friends', { ...Object.fromEntries(Object.entries(read<Record<string, Card>>('friends', {})).slice(-30)), [seed]: card });
    setMe(card);
    const won = rival ? beats(card, rival) >= 0 : score >= 6;
    recordResult({ mode: 'friend', daily: false, won, points: score * 10, found: qs.filter((q, k) => m[k] === '1' && q.kind !== 'near' && q.kind !== 'closest').map((q) => q.of), mark: score });
    if (rival) unlock('friend');
    if (won) sfx.victory();
    else sfx.defeat();
  };
  const begin = () => {
    sfx.bell();
    clockRef.current = { from: Date.now(), sum: 0 };
    setMarks('');
    setOn(true);
  };
  const fresh = () => {
    if (rival) return go('defi');
    setSeed(newSeed());
    setMe(null);
    setOn(false);
    setMarks('');
  };
  if (me) {
    const d = rival ? beats(me, rival) : 0;
    return (
      <Frame meta={meta}>
        <div className="es-stamp mx-auto max-w-3xl" data-testid="friend-end">
          <div className="p-4 sm:p-6">
            <div className="flex flex-col items-center gap-5 text-center sm:flex-row sm:text-left">
              <Postmark thunk top={rival ? L('Verdict', 'Verdict') : L('Défi prêt', 'Challenge ready')} main={rival ? (d > 0 ? L('Gagné', 'You win') : d < 0 ? L('Perdu', 'You lose') : L('Égalité', 'A draw')) : `${me.score}/10`} size={160} color={d < 0 ? 'rgb(var(--ink-2))' : undefined} />
              <div className="flex-1"><h2 className="text-4xl">{rival ? (d > 0 ? L('Tu passes devant', 'You’re ahead') : d < 0 ? L('Ton ami garde l’avantage', 'Your friend stays ahead') : L('Exactement pareil', 'Dead level')) : L('À qui le tour ?', 'Whose turn is it?')}</h2><p className="mt-1 text-lg text-ink-2">{rival ? L('À score égal, le plus rapide l’emporte.', 'If scores are level, the faster one wins.') : L('Envoie le lien : ton ami aura exactement les mêmes dix questions.', 'Send the link: your friend will get exactly the same ten questions.')}</p></div>
            </div>
            <table className="mt-5 w-full text-left text-lg"><tbody>{([[L('Toi', 'You'), me], ...(rival ? [[L('Ton ami', 'Your friend'), rival]] : [])] as [string, Card][]).map(([who, c]) => <tr key={who} className="border-t-2 border-ink-3"><td className="py-2.5 pr-3 font-semibold">{who}</td><td className="font-gauge">{c.score}/10</td><td className="font-gauge">{mins(c.secs)}</td><td className="hidden text-right tracking-wider sm:table-cell">{squares(c.marks)}</td></tr>)}</tbody></table>
            <Send card={me} answer={!!rival} />
            <button className="es-btn2 mt-3 w-full" onClick={fresh} data-testid="friend-new">{L('Préparer un nouveau défi', 'Make a new challenge')}</button>
          </div>
        </div>
      </Frame>
    );
  }
  return (
    <Frame meta={meta}>
      {on && marks.length < qs.length ? (
        <div className="es-sheet mx-auto max-w-3xl p-5 sm:p-6"><Question key={marks.length} q={qs[marks.length]} step={`${marks.length + 1}/${qs.length}`} instant={() => (clockRef.current.sum += Date.now() - clockRef.current.from)} onDone={next} /></div>
      ) : (
        <div className="es-sheet mx-auto flex max-w-3xl flex-col items-center gap-6 p-6 text-center sm:flex-row sm:p-8 sm:text-left">
          <div className="flex shrink-0 -space-x-6">{['BRA', 'JPN'].map((id, i) => <Flag key={id} id={id} className={`h-20 w-28 ${i ? 'rotate-6' : '-rotate-6'}`} />)}</div>
          <div className="flex-1">
            <h2 className="text-4xl">{rival ? L(`On te défie : ${rival.score} sur 10`, `You’ve been challenged: ${rival.score} out of 10`) : L('Dix questions, un lien', 'Ten questions, one link')}</h2>
            <p className="mt-2 text-lg text-ink-2">{rival ? L(`En ${mins(rival.secs)}. Les mêmes questions t’attendent, dans le même ordre.`, `In ${mins(rival.secs)}. The same questions are waiting for you, in the same order.`) : code ? L('Ce lien de défi est abîmé. Demande à ton ami de le renvoyer, ou prépare le tien.', 'This challenge link is damaged. Ask your friend to send it again, or make your own.') : L('Joue d’abord. À la fin, tu reçois un lien à envoyer à qui tu veux.', 'You play first. At the end you get a link to send to anyone.')}</p>
            <button className="es-btn mt-5" onClick={begin} data-testid="friend-start">{rival ? L('Relever le défi', 'Take the challenge') : L('Commencer', 'Start')}</button>
          </div>
        </div>
      )}
    </Frame>
  );
}
const newSeed = () => Math.floor(Math.random() * 36 ** 6).toString(36).padStart(6, '0');
const beats = (a: Card, b: Card) => a.score - b.score || b.secs - a.secs;
function Send({ card, answer }: { card: Card; answer: boolean }) {
  const [copied, setCopied] = useState(false);
  const url = `${window.location.origin}${window.location.pathname}#/defi?c=${encode(card)}`;
  const text = answer ? L(`J’ai fait ${card.score} sur 10 à ton défi Escales.`, `I scored ${card.score} out of 10 on your Stopovers challenge.`) : L(`J’ai fait ${card.score} sur 10 à Escales. Fais mieux :`, `I scored ${card.score} out of 10 on Stopovers. Beat that:`);
  return (
    <div className="mt-5 bg-paper-2 p-4">
      <p className="font-semibold">{answer ? L('Renvoie-lui ton résultat', 'Send your result back') : L('Ton lien de défi', 'Your challenge link')}</p>
      <input readOnly value={url} onFocus={(e) => e.target.select()} aria-label={L('Lien du défi', 'Challenge link')} className="es-input mt-2 !py-2 !text-base" data-testid="friend-link" />
      <div className="mt-3 flex flex-wrap gap-2">
        <button className="es-btn" onClick={async () => { sfx.click(); try { await navigator.clipboard.writeText(`${text} ${url}`); setCopied(true); window.setTimeout(() => setCopied(false), 1800); } catch { /* le lien reste sélectionnable */ } }} data-testid="friend-copy"><Copy className="h-5 w-5" /> {copied ? L('Copié', 'Copied') : L('Copier le lien', 'Copy the link')}</button>
        {'share' in navigator && <button className="es-btn2" onClick={() => void navigator.share({ text, url }).catch(() => undefined)}><Share2 className="h-4 w-4" /> {L('Partager', 'Share')}</button>}
      </div>
      <p className="mt-3 text-ink-2">{L('Le lien contient les questions et ton score, rien d’autre.', 'The link holds the questions and your score, nothing else.')}</p>
    </div>
  );
}
