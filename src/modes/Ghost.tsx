import { useEffect, useMemo, useRef, useState } from 'react';
import { AircraftPic } from '../components/Aircraft';
import { Choice } from '../components/Choice';
import { Frame } from '../components/Frame';
import { Outline, WorldMap } from '../components/maps';
import { zoomOn } from '../components/Question';
import { Flag, num, Postmark } from '../components/ui';
import type { Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { finish, ghost, LAPS, PENALTY, posAt } from '../lib/ghost';
import { L, locale } from '../lib/i18n';
import { ask, draw, FEEDBACK, kindsFor, type Ask, type Kind } from '../lib/questions';
import { formatDate, pick } from '../lib/random';

const secs = (ms: number) => (ms / 1000).toLocaleString(locale(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
const KINDS: Kind[] = ['flag', 'flagOf', 'flagOf', 'cap', 'capOf', 'shapeOf', 'spot', 'near'];
/** Question rapide sur un pays connu, jamais deux fois le même de suite. */
function quick(past: string[]): Ask {
  for (;;) {
    const c = draw(Math.random() < 0.8 ? 0 : 1, Math.random);
    const kind = pick(KINDS);
    if (!past.includes(c.id) && kindsFor(c.id).includes(kind)) return ask(kind, c.id);
  }
}
const Spot = ({ id }: { id: string }) => {
  const fill = useMemo(() => (x: string) => (x === id ? '#ffc93c' : 'rgb(var(--sea-light))'), [id]);
  return <WorldMap className="h-48 w-full sm:h-56" fill={fill} smallFill={(x) => (x === id ? '#ffc93c' : 'none')} focus={zoomOn(id)} />;
};
function Fast({ q, onDone }: { q: Ask; onDone: (ok: boolean) => void }) {
  const view = q.flag ? <Flag id={q.flag} className="h-28 w-[149px]" /> : q.shape ? <div className="bg-sea p-3"><Outline id={q.shape} className="h-28 w-28" /></div> : q.spot ? <Spot id={q.spot} /> : undefined;
  return <Choice fast bare={q.kind === 'flag'} ask={q.ask} big={q.big} view={view} options={q.options} answer={q.answer} back={FEEDBACK(q)} onDone={onDone} />;
}
export function GhostMode({ meta }: { meta: Mode }) {
  const [g, setG] = useState(ghost);
  const [phase, setPhase] = useState<'idle' | 'ready' | 'run' | 'end'>('idle');
  const [count, setCount] = useState(3);
  const [asked, setAsked] = useState(0);
  const [end, setEnd] = useState<ReturnType<typeof finish> | null>(null);
  const [now, setNow] = useState(0);
  const track = useRef<HTMLDivElement>(null);
  const t0 = useRef(0);
  const extra = useRef(0);
  const marks = useRef<number[]>([]);
  const past = useRef<string[]>([]);
  const good = useRef<string[]>([]);
  const q = useMemo(() => { const x = quick(past.current); past.current = [...past.current, x.of].slice(-20); return x; }, [asked]);
  useEffect(() => {
    if (phase !== 'ready') return;
    sfx.click();
    const t = window.setTimeout(() => { if (count > 1) return setCount(count - 1); t0.current = performance.now(); setPhase('run'); sfx.plane(); }, 700);
    return () => window.clearTimeout(t);
  }, [phase, count]);
  useEffect(() => {
    if (phase !== 'run') return;
    const t = window.setInterval(() => setNow(performance.now() - t0.current + extra.current), 60);
    return () => window.clearInterval(t);
  }, [phase]);
  const go = () => {
    marks.current = [];
    good.current = [];
    extra.current = 0;
    setNow(0);
    setEnd(null);
    setG(ghost());
    setAsked(asked + 1);
    setCount(3);
    setPhase('ready');
    // Sur téléphone, la piste et la question doivent tenir ensemble à l'écran.
    if (window.innerWidth < 640) track.current?.scrollIntoView({ block: 'start' });
  };
  const answer = (ok: boolean) => {
    const t = performance.now() - t0.current + extra.current;
    if (ok) {
      marks.current = [...marks.current, t];
      good.current = [...good.current, q.of];
    } else extra.current += PENALTY;
    if (marks.current.length < LAPS) return setAsked(asked + 1);
    const r = finish(marks.current, good.current);
    setNow(t);
    setEnd(r);
    setPhase('end');
    (r.won ? sfx.victory : sfx.defeat)();
  };
  const mine = marks.current.length;
  const theirs = phase === 'idle' || phase === 'ready' ? 0 : posAt(g.marks, now);
  const total = g.marks[g.marks.length - 1];
  return (
    <Frame meta={meta}>
      <div ref={track} className="es-sheet mb-4 scroll-mt-20 p-4 sm:p-5" data-testid="track">
        <div className="mb-2 flex items-baseline justify-between gap-4"><p className="text-lg font-bold">{phase === 'idle' || phase === 'ready' ? (g.at ? L(`Ton record : ${secs(total)} s, le ${formatDate(g.at)}`, `Your record: ${secs(total)} s, on ${formatDate(g.at)}`) : L(`Temps à battre : ${secs(total)} s`, `Time to beat: ${secs(total)} s`)) : phase === 'end' ? (end?.won ? L('Tu te poses en premier', 'You land first') : L('Le fantôme se pose en premier', 'The ghost lands first')) : mine >= theirs ? L('Tu es devant', 'You’re ahead') : L('Le fantôme est devant', 'The ghost is ahead')}</p><p className="font-gauge text-2xl font-bold">{secs(now)} s</p></div>
        {([['me', mine, '#d63020'], ['ghost', theirs, '#c4d0dc']] as const).map(([k, at, c]) => (
          <div key={k} className="relative h-11 border-b-2 sm:h-14 border-dashed border-ink-3">
            <div className="absolute inset-y-0 left-6 right-6"><span className="absolute top-0 h-11 w-16 sm:h-14 sm:w-20 -translate-x-1/2" style={{ left: `${(Math.min(LAPS, at) / LAPS) * 100}%`, transition: k === 'me' ? 'left .5s cubic-bezier(.2,.8,.3,1)' : 'left .08s linear', opacity: k === 'me' ? 1 : 0.6 }}><AircraftPic k="hopper" color={c} className="h-full w-full" /></span></div>
          </div>
        ))}
      </div>
      <div className="es-stamp min-h-[340px]">
        <div className="p-3 sm:p-5">
          {phase === 'idle' && <div className="py-12 text-center"><p className="mx-auto max-w-md text-xl text-ink-2">{L(`${LAPS} bonnes réponses pour atterrir. Une erreur coûte deux secondes.`, `${LAPS} right answers to land. A mistake costs two seconds.`)}</p><button className="es-btn mt-6 !px-8 !py-3.5 !text-2xl" onClick={go} data-testid="race">{L('Décoller', 'Take off')}</button></div>}
          {phase === 'ready' && <p key={count} className="es-thunk py-16 text-center font-head text-9xl font-extrabold">{count}</p>}
          {phase === 'run' && <Fast key={asked} q={q} onDone={answer} />}
          {phase === 'end' && end && (
            <div className="flex flex-col items-center py-6 text-center" data-testid="race-end" data-won={end.won}>
              <Postmark thunk top={end.won ? L('Record', 'Record') : L('Arrivée', 'Arrival')} main={`${secs(marks.current[LAPS - 1])} s`} size={170} color={end.won ? undefined : 'rgb(var(--ink-2))'} />
              <h2 className="mt-3 text-4xl">{end.won ? L('Nouveau record', 'New record') : L('Le fantôme se pose avant toi', 'The ghost lands first')}</h2>
              <p className="mt-2 text-lg text-ink-2">{end.won ? L(`${secs(end.gap)} s de mieux. Ce vol devient ton nouveau fantôme.`, `${secs(end.gap)} s faster. This flight becomes your new ghost.`) : L(`${end.gap < 3000 ? 'À seulement' : 'À'} ${secs(end.gap)} s près.`, `${end.gap < 3000 ? 'Only' : ''} ${secs(end.gap)} s behind.`)} {L(`+${num(end.points)} points.`, `+${num(end.points)} points.`)}</p>
              <button className="es-btn mt-5" onClick={go} autoFocus data-testid="race-again">{end.won ? L('Faire encore mieux', 'Go even faster') : L('Prendre ma revanche', 'Try to beat it')}</button>
            </div>
          )}
        </div>
      </div>
    </Frame>
  );
}
