import { Check, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { FEEDBACK, type Ask } from '../lib/questions';
import { BY_ID } from '../lib/world';
import { Outline, WorldMap } from './maps';
import { Flag } from './ui';

/** Zoom qui montre un pays et ses alentours. */
export const zoomOn = (id: string): [number, number, number] => {
  const c = BY_ID[id];
  return [c.at[1], c.at[0], Math.min(9, Math.max(1.25, 3300 / Math.sqrt(c.area)))];
};
const SpotMap = ({ id }: { id: string }) => {
  const fill = useMemo(() => (x: string) => (x === id ? '#ffc93c' : 'rgb(var(--sea-light))'), [id]);
  const dots = useMemo(() => (x: string) => (x === id ? '#ffc93c' : 'none'), [id]);
  return <WorldMap key={id} className="h-56 sm:h-72" fill={fill} smallFill={dots} focus={zoomOn(id)} />;
};

/**
 * Une question : on répond, on voit la correction, on continue.
 * `hidden` retire des réponses, `seconds` ajoute un compte à rebours.
 */
export function Question({ q, step, onDone, hidden = [], seconds, instant }: { q: Ask; step?: string; onDone: (ok: boolean) => void; hidden?: string[]; seconds?: number; instant?: (ok: boolean) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const over = pick !== null;
  const left = useRef(0);
  const choose = (id: string) => {
    if (over) return;
    const ok = id === q.answer;
    if (ok) sfx.correct();
    else sfx.wrong();
    setPick(id);
    instant?.(ok);
  };
  const act = useRef(choose);
  act.current = choose;
  useEffect(() => {
    if (!seconds || over) return;
    left.current = window.setTimeout(() => act.current(''), seconds * 1000);
    return () => window.clearTimeout(left.current);
  }, [seconds, over]);
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const o = q.options[Number(e.key) - 1];
      if (o && !hidden.includes(o.id)) act.current(o.id);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, [q, hidden]);
  const pics = q.options[0].show === 'shape' || (q.options[0].show === 'flag' && q.kind === 'flag');
  const ok = pick === q.answer;
  return (
    <div data-testid="ask" data-answer={import.meta.env.DEV ? q.answer : undefined}>
      <p className="flex justify-between gap-4 text-lg text-ink-2"><span>{q.ask}</span>{step && <span className="shrink-0 font-gauge text-base">{step}</span>}</p>
      {seconds && <div className="mt-2 h-2.5 bg-paper-3"><div className="h-full origin-left bg-stamp" style={{ animation: `es-time ${seconds}s linear both`, animationPlayState: over ? 'paused' : 'running' }} /></div>}
      {q.spot && <div className="mt-4"><SpotMap id={q.spot} /></div>}
      {(q.big || q.flag || q.shape) && (
        <div className="my-5 flex flex-col items-center gap-4 text-center">
          {q.flag && <Flag id={q.flag} className="h-36 w-48 sm:h-44 sm:w-[235px]" />}
          {q.shape && <div className="bg-sea p-4"><Outline id={q.shape} className="h-40 w-40 sm:h-48 sm:w-48" /></div>}
          {q.big && <h3 className="text-5xl">{q.big}</h3>}
        </div>
      )}
      <div className={`mt-4 grid gap-2.5 ${pics ? 'grid-cols-2 sm:grid-cols-3' : 'grid-cols-1 sm:grid-cols-2'} ${pics && q.options.length === 4 ? 'sm:!grid-cols-4' : ''}`}>
        {q.options.map((o, i) => {
          const gone = hidden.includes(o.id);
          const state = !over ? (gone ? 'gone' : '') : o.id === q.answer ? 'ok' : o.id === pick ? 'ko' : 'off';
          return (
            <button key={o.id} disabled={over || gone} onClick={() => choose(o.id)} data-testid="ask-option" data-id={o.id} aria-label={pics && !over ? L(`Réponse ${i + 1}`, `Answer ${i + 1}`) : o.label} className={`relative flex min-h-[58px] items-center gap-3 border-2 px-3.5 py-2 text-left text-lg font-semibold ${pics ? 'flex-col justify-center text-center' : ''} ${state === 'ok' ? 'border-ok bg-ok text-white' : state === 'ko' ? 'es-shake border-ko bg-ko text-white' : state === 'off' ? 'border-ink-3 opacity-50' : state === 'gone' ? 'border-dashed border-ink-3 opacity-25' : 'border-ink-3 hover:border-ink hover:bg-paper-2'}`}>
              {!pics && <span className="hidden font-gauge text-sm opacity-60 sm:block" aria-hidden>{i + 1}</span>}
              {o.show === 'flag' && <Flag id={o.id} className={pics ? 'h-16 w-[86px]' : 'h-7 w-9 shrink-0'} />}
              {o.show === 'shape' && <Outline id={o.id} className="h-20 w-20" fill={over ? '#ffc93c' : 'rgb(var(--sea-light))'} />}
              {(!pics || over) && <span className={pics ? 'text-base leading-tight' : 'min-w-0 flex-1'}>{o.label}</span>}
              {!pics && (state === 'ok' ? <Check className="h-6 w-6 shrink-0" /> : state === 'ko' ? <X className="h-6 w-6 shrink-0" /> : null)}
            </button>
          );
        })}
      </div>
      <div className="mt-4 flex min-h-[52px] flex-wrap items-center justify-between gap-3">
        <p className="text-lg font-medium" aria-live="polite">{over && (ok ? L('Exact.', 'Correct.') : pick === '' ? `${L('Trop tard.', 'Too late.')} ${FEEDBACK(q)}` : FEEDBACK(q))}</p>
        {over && <button className="es-btn" onClick={() => onDone(ok)} autoFocus data-testid="ask-next">{L('Continuer', 'Continue')}</button>}
      </div>
    </div>
  );
}
