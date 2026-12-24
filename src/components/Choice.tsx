import { Check, X } from 'lucide-react';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { Outline } from './maps';
import { Flag } from './ui';

export interface Pick { id: string; label: string; show?: 'flag' | 'shape'; }
/**
 * Question à choix, avec une illustration libre. `fast` enchaîne sans bouton, pour les courses.
 * `bare` : l'image suffit, son nom reste caché jusqu'à la réponse.
 */
export function Choice({ ask, big, view, options, answer, back, step, fast, bare, why, onDone }: { ask: string; big?: string; view?: ReactNode; options: Pick[]; answer: string; back: string; step?: string; fast?: boolean; bare?: boolean; why?: string; onDone: (ok: boolean) => void }) {
  const [pick, setPick] = useState<string | null>(null);
  const timer = useRef(0);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const over = pick !== null;
  const ok = pick === answer;
  const choose = (id: string) => {
    if (over) return;
    const good = id === answer;
    (good ? sfx.correct : sfx.wrong)();
    setPick(id);
    if (fast) timer.current = window.setTimeout(() => onDone(good), good ? 260 : 900);
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      if ((e.target as HTMLElement).tagName === 'INPUT') return;
      const o = options[Number(e.key) - 1];
      if (o) choose(o.id);
    };
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  });
  return (
    <div data-testid="choice" data-answer={import.meta.env.DEV ? answer : undefined}>
      <p className="flex justify-between gap-4 text-lg text-ink-2"><span>{ask}</span>{step && <span className="shrink-0 font-gauge text-base">{step}</span>}</p>
      {view && <div className="mt-4 flex justify-center">{view}</div>}
      {big && <h3 className="my-5 text-center text-5xl">{big}</h3>}
      <div className={`mt-4 grid gap-2.5 ${bare ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-1 sm:grid-cols-2'}`}>
        {options.map((o, i) => {
          const state = !over ? '' : o.id === answer ? 'ok' : o.id === pick ? 'ko' : 'off';
          return (
            <button key={o.id} disabled={over} onClick={() => choose(o.id)} data-testid="choice-option" data-id={o.id} aria-label={bare && !over ? L(`Réponse ${i + 1}`, `Answer ${i + 1}`) : o.label} className={`flex min-h-[58px] items-center gap-3 border-2 px-3.5 py-2 text-left text-lg font-semibold ${bare ? 'flex-col justify-center text-center' : ''} ${state === 'ok' ? 'border-ok bg-ok text-white' : state === 'ko' ? 'es-shake border-ko bg-ko text-white' : state === 'off' ? 'border-ink-3 opacity-50' : 'border-ink-3 hover:border-ink hover:bg-paper-2'}`}>
              {!bare && <span className="hidden font-gauge text-sm opacity-60 sm:block" aria-hidden>{i + 1}</span>}
              {o.show === 'flag' && <Flag id={o.id} className={bare ? 'h-16 w-[86px]' : 'h-7 w-9 shrink-0'} />}
              {o.show === 'shape' && <Outline id={o.id} className="h-20 w-20" fill={over ? '#ffc93c' : 'rgb(var(--sea-light))'} />}
              {(!bare || over) && <span className={bare ? 'text-base leading-tight' : 'min-w-0 flex-1'}>{o.label}</span>}
              {!bare && (state === 'ok' ? <Check className="h-6 w-6 shrink-0" /> : state === 'ko' ? <X className="h-6 w-6 shrink-0" /> : null)}
            </button>
          );
        })}
      </div>
      {!fast && (
        <div className="mt-4 flex min-h-[52px] flex-wrap items-center justify-between gap-3">
          <p className="max-w-lg flex-1 text-lg font-medium" aria-live="polite">{over && <>{ok ? L('Exact.', 'Correct.') : L(`C’était : ${back}.`, `It was ${back}.`)} {why}</>}</p>
          {over && <button className="es-btn" onClick={() => onDone(ok)} autoFocus data-testid="choice-next">{L('Continuer', 'Continue')}</button>}
        </div>
      )}
    </div>
  );
}
