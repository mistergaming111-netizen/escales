import { useMemo, useState } from 'react';
import { Frame } from '../components/Frame';
import { Pin, WorldMap } from '../components/maps';
import { Flag, num, ResultCard, SearchBox } from '../components/ui';
import type { Mode } from '../data/modes';
import { useSession } from '../hooks/useSession';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { dailyRng, pick, shuffle } from '../lib/random';
import { unlock } from '../lib/storage';
import { BY_ID, COUNTRIES, distance, FAMOUS, project, route, SHAPE_OF, WITH_CAPITAL, type Country } from '../lib/world';

const OK = '#2f9e5b';
const KO = '#e2542f';
const BLANK = '#f4efe2';

/* ---------- Passe-frontières ---------- */
interface B {
  names: string[];
  done: boolean;
  won: boolean;
}
const LINKED = COUNTRIES.filter((c) => c.near.length > 0 && c.area > 2000);
function makeTrip(rng: () => number) {
  for (;;) {
    const a = pick(LINKED, rng);
    const b = pick(LINKED, rng);
    const r = a === b ? null : route(a.id, b.id);
    if (r && r.length >= 4 && r.length <= 8) return { a, b, best: r };
  }
}
export function BordersMode({ meta }: { meta: Mode }) {
  const g = useSession<B>('borders', { names: [], done: false, won: false });
  const { s, setS } = g;
  const trip = useMemo(() => makeTrip(g.daily ? dailyRng('borders') : Math.random), [g.daily, g.run]);
  const steps = trip.best.length - 2;
  const max = steps + 4;
  /** Un pays est « sur la route » s'il se trouve sur un des plus courts chemins. */
  const onWay = (id: string) => (route(trip.a.id, id)?.length ?? 99) + (route(id, trip.b.id)?.length ?? 99) - 1 === trip.best.length;
  const linked = (names: string[]) => {
    const set = new Set([...names, trip.b.id]);
    const seen = new Set([trip.a.id]);
    const queue = [trip.a.id];
    while (queue.length) for (const n of BY_ID[queue.pop()!].near) if (set.has(n) && !seen.has(n)) (seen.add(n), queue.push(n));
    return seen.has(trip.b.id);
  };
  const add = (c: Country) => {
    if (s.done || c === trip.a || c === trip.b || s.names.includes(c.id)) return;
    const names = [...s.names, c.id];
    const won = linked(names);
    const done = won || names.length >= max;
    setS({ names, done, won });
    if (!done) return onWay(c.id) ? sfx.correct() : sfx.wrong();
    if (won && names.length === steps) unlock('route');
    g.finish({ won, points: points(won, names.length), found: won ? [trip.a.id, trip.b.id, ...names.filter(onWay)] : [] });
  };
  const points = (won: boolean, n: number) => (won ? 70 + steps * 12 - (n - steps) * 14 : 0);
  const tint = useMemo(() => Object.fromEntries([...s.names.map((n) => [n, onWay(n) ? OK : '#f2914a']), [trip.a.id, '#ffc93c'], [trip.b.id, '#ffc93c'], ...(s.done && !s.won ? trip.best.slice(1, -1).filter((n) => !s.names.includes(n)).map((n) => [n, '#9fd3b4']) : [])]), [s, trip]); // eslint-disable-line react-hooks/exhaustive-deps
  const fill = useMemo(() => (id: string) => tint[id] ?? BLANK, [tint]);
  const focus = useMemo<[number, number, number]>(() => {
    const p = trip.best.map((n) => project(BY_ID[n].at[1], BY_ID[n].at[0]));
    const [x0, x1] = [Math.min(...p.map((q) => q[0])), Math.max(...p.map((q) => q[0]))];
    const [y0, y1] = [Math.min(...p.map((q) => q[1])), Math.max(...p.map((q) => q[1]))];
    const lat = trip.best.reduce((t, n) => t + BY_ID[n].at[0], 0) / p.length;
    const lon = trip.best.reduce((t, n) => t + BY_ID[n].at[1], 0) / p.length;
    return [lon, lat, Math.min(6, Math.max(1.3, 1000 / Math.max(x1 - x0 + 130, (y1 - y0 + 90) * 1.9)))];
  }, [trip]);
  return (
    <Frame meta={meta} daily={g.daily} setDaily={g.setDaily}>
      <div className="mb-4 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 bg-paper px-4 py-3 font-head text-3xl font-bold text-ink" data-testid="trip">
        <span className="flex items-center gap-3"><Flag id={trip.a.id} className="h-8 w-11" /> {trip.a.name}</span>
        <span className="text-stamp">{L('vers', 'to')}</span>
        <span className="flex items-center gap-3"><Flag id={trip.b.id} className="h-8 w-11" /> {trip.b.name}</span>
      </div>
      <WorldMap fill={fill} focus={focus} small={false} className="h-[52vh] min-h-[300px]">
        {[trip.a, trip.b].map((c) => <Pin key={c.id} lon={c.at[1]} lat={c.at[0]} color="#ffc93c" />)}
      </WorldMap>
      <div className="mx-auto mt-4 max-w-2xl space-y-3">
        {!s.done && <SearchBox onPick={add} used={[trip.a.id, trip.b.id, ...s.names]} autoFocus />}
        {!s.done && <p className="font-semibold text-white">{L(`Il faut au moins ${steps} pays. Il te reste ${max - s.names.length} propositions.`, `You need at least ${steps} countries. You have ${max - s.names.length} guesses left.`)}</p>}
        {s.done && (
          <ResultCard won={s.won} title={s.won ? L(`Passé en ${s.names.length} pays`, `Through in ${s.names.length} countries`) : L('Refoulé à la frontière', 'Turned back at the border')} points={points(s.won, s.names.length)} name={meta.name} grid={s.names.map((n) => (onWay(n) ? '🟩' : '🟧')).join('')} daily={g.daily} onNext={g.next}>
            {L('Un des plus courts chemins :', 'One of the shortest routes:')} {trip.best.map((n) => BY_ID[n].name).join(', ')}.
          </ResultCard>
        )}
        <ul className="flex flex-wrap gap-2">
          {s.names.map((n) => <li key={n} className="flex items-center gap-2 bg-paper px-3 py-1.5 font-semibold text-ink" style={{ borderLeft: `8px solid ${onWay(n) ? OK : '#f2914a'}` }}><Flag id={n} className="h-4 w-6" /> {BY_ID[n].name}</li>)}
        </ul>
      </div>
    </Frame>
  );
}

/* ---------- Le doigt sur la carte ---------- */
interface F {
  picks: string[];
  done: boolean;
}
const SHOWN = FAMOUS.filter((c) => SHAPE_OF[c.id]);
const OTHERS = COUNTRIES.filter((c) => SHAPE_OF[c.id] && !FAMOUS.includes(c));
export function FingerMode({ meta }: { meta: Mode }) {
  const g = useSession<F>('finger', { picks: [], done: false });
  const { s, setS } = g;
  const [show, setShow] = useState(false);
  const list = useMemo(() => {
    const rng = g.daily ? dailyRng('finger') : Math.random;
    return [...shuffle(SHOWN, rng).slice(0, 7), ...shuffle(OTHERS, rng).slice(0, 3)];
  }, [g.daily, g.run]);
  // Après une réponse, la manche reste affichée jusqu'au bouton Suivant.
  const at = Math.min(9, s.picks.length - (show ? 1 : 0));
  const cur = list[Math.max(0, at)];
  const good = s.picks.filter((p, i) => p === list[i].id).length;
  const click = (id: string) => {
    if (s.done || show || !id) return;
    const picks = [...s.picks, id];
    const ok = id === cur.id;
    const done = picks.length === 10;
    if (ok) sfx.correct();
    else sfx.wrong();
    setS({ picks, done });
    setShow(!done);
    if (done) {
      const n = picks.filter((p, i) => p === list[i].id).length;
      if (n === 10) unlock('finger10');
      window.setTimeout(() => g.finish({ won: n >= 6, points: n * 12 + (n === 10 ? 30 : 0), found: picks.filter((p, i) => p === list[i].id), mark: n }), 500);
    }
  };
  const last = s.picks[s.picks.length - 1];
  const lastTarget = list[s.picks.length - 1];
  const tint = useMemo(() => {
    if (s.done) return Object.fromEntries(list.map((c, i) => [c.id, s.picks[i] === c.id ? OK : KO]));
    return show ? { [last]: KO, [lastTarget.id]: OK } : {};
  }, [s, show, list, last, lastTarget]);
  const fill = useMemo(() => (id: string) => (tint as Record<string, string>)[id] ?? BLANK, [tint]);
  const focus = useMemo<[number, number, number] | null>(() => (show && last !== lastTarget.id ? [lastTarget.at[1], lastTarget.at[0], 2.6] : null), [show, last, lastTarget]);
  return (
    <Frame meta={meta} daily={g.daily} setDaily={(d) => (setShow(false), g.setDaily(d))}>
      {!s.done && (
        <div className="mb-3 flex min-h-[72px] flex-wrap items-center justify-between gap-3 bg-paper px-4 py-3 text-ink">
          <p className="font-head text-4xl font-extrabold" data-testid="finger-target">{cur.name}</p>
          <div className="flex items-center gap-4">
            {show && <p className={`text-lg font-bold ${last === lastTarget.id ? 'text-ok' : 'text-ko'}`}>{last === lastTarget.id ? L('Bien vu', 'Well spotted') : L(`Tu as montré : ${BY_ID[last].name}`, `You pointed at: ${BY_ID[last].name}`)}</p>}
            {show ? <button className="es-btn !py-1.5" onClick={() => (sfx.click(), setShow(false))} data-testid="finger-next" autoFocus>{L('Suivant', 'Next')}</button> : <span className="font-gauge">{s.picks.length + 1}/10</span>}
          </div>
        </div>
      )}
      <WorldMap key={g.run} fill={fill} onPick={click} focus={focus} className="h-[60vh] min-h-[320px]" />
      <Dots n={10} marks={s.picks.map((p, i) => p === list[i].id)} />
      {s.done && <div className="mt-4"><ResultCard won={good >= 6} title={L(`${good} sur 10`, `${good} out of 10`)} points={good * 12 + (good === 10 ? 30 : 0)} name={meta.name} grid={s.picks.map((p, i) => (p === list[i].id ? '🟩' : '🟥')).join('')} daily={g.daily} onNext={() => (setShow(false), g.next())} /></div>}
    </Frame>
  );
}
export function Dots({ n, marks }: { n: number; marks: boolean[] }) {
  return <div className="mt-3 flex justify-center gap-1.5" aria-hidden>{Array.from({ length: n }, (_, i) => <span key={i} className={`h-3 w-7 ${marks[i] === undefined ? 'bg-white/30' : marks[i] ? 'bg-[#7fe0a3]' : 'bg-[#ff8a6b]'}`} />)}</div>;
}

/* ---------- L'épingle ---------- */
interface P {
  drops: [number, number][];
  done: boolean;
}
const CITIES = WITH_CAPITAL.filter((c) => c.pop > 1_500_000);
const worth = (km: number) => Math.max(0, Math.round(40 * Math.exp(-km / 900)));
export function PinMode({ meta }: { meta: Mode }) {
  const g = useSession<P>('pin', { drops: [], done: false });
  const { s, setS } = g;
  const [show, setShow] = useState(false);
  const list = useMemo(() => shuffle(CITIES, g.daily ? dailyRng('pin') : Math.random).slice(0, 5), [g.daily, g.run]);
  const cur = list[Math.max(0, Math.min(4, s.drops.length - (show ? 1 : 0)))];
  const kms = s.drops.map(([lon, lat], i) => distance([lat, lon], list[i].cap));
  const total = kms.reduce((a, k) => a + worth(k), 0);
  const drop = (_: string, lon: number, lat: number) => {
    if (s.done || show) return;
    const drops: P['drops'] = [...s.drops, [lon, lat]];
    const km = distance([lat, lon], cur.cap);
    if (km < 50) unlock('pin');
    if (Math.abs(lon) < 2.5 && Math.abs(lat) < 2.5) unlock('zero');
    if (km < 700) sfx.correct();
    else sfx.wrong();
    const done = drops.length === 5;
    setS({ drops, done });
    setShow(!done);
    if (done) {
      const all = drops.map(([x, y], i) => distance([y, x], list[i].cap));
      window.setTimeout(() => g.finish({ won: all.filter((k) => k < 1000).length >= 3, points: all.reduce((a, k) => a + worth(k), 0), found: list.filter((_, i) => all[i] < 400).map((c) => c.id) }), 500);
    }
  };
  const seen = s.done ? [0, 1, 2, 3, 4] : show ? [s.drops.length - 1] : [];
  const fill = useMemo(() => () => BLANK, []);
  return (
    <Frame meta={meta} daily={g.daily} setDaily={(d) => (setShow(false), g.setDaily(d))}>
      {!s.done && (
        <div className="mb-3 flex min-h-[72px] flex-wrap items-center justify-between gap-3 bg-paper px-4 py-3 text-ink">
          <p className="font-head text-4xl font-extrabold" data-testid="pin-target">{cur.capital} <span className="text-2xl font-bold text-ink-2">{cur.name}</span></p>
          <div className="flex items-center gap-4">
            {show && <p className="text-lg font-bold">{L('À', '')} {num(kms[kms.length - 1])} km{L('', ' away')}, +{worth(kms[kms.length - 1])}</p>}
            {show ? <button className="es-btn !py-1.5" onClick={() => (sfx.click(), setShow(false))} data-testid="pin-next" autoFocus>{L('Suivant', 'Next')}</button> : <span className="font-gauge">{s.drops.length + 1}/5</span>}
          </div>
        </div>
      )}
      <WorldMap key={g.run} fill={fill} small={false} onPick={drop} className="h-[60vh] min-h-[320px]">
        {seen.map((i) => {
          const [a, b] = [project(...s.drops[i]), project(list[i].cap[1], list[i].cap[0])];
          return (
            <g key={i}>
              <path d={`M${a.join(' ')}L${b.join(' ')}`} stroke="#10243a" strokeWidth="2" strokeDasharray="6 5" vectorEffect="non-scaling-stroke" />
              <Pin lon={s.drops[i][0]} lat={s.drops[i][1]} />
              <Pin lon={list[i].cap[1]} lat={list[i].cap[0]} color={OK} />
            </g>
          );
        })}
      </WorldMap>
      {s.done && (
        <div className="mt-4">
          <ResultCard won={kms.filter((k) => k < 1000).length >= 3} title={L(`${total} points sur 200`, `${total} points out of 200`)} points={total} name={meta.name} grid={kms.map((k) => (k < 300 ? '🟩' : k < 1000 ? '🟨' : k < 2500 ? '🟧' : '🟥')).join('')} daily={g.daily} onNext={() => (setShow(false), g.next())}>
            {list.map((c, i) => <span key={c.id} className="mr-4 inline-block">{c.capital} : {num(kms[i])} km</span>)}
          </ResultCard>
        </div>
      )}
    </Frame>
  );
}
