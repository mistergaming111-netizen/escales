import { CalendarDays, HelpCircle, Infinity as Loop } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import type { Mode } from '../data/modes';
import { L } from '../lib/i18n';
import { formatDate, isArchive, playKey } from '../lib/random';
import { statOf } from '../lib/storage';
import { Countdown, Modal } from './ui';

/** En-tête commun à tous les jeux. */
export function Frame({ meta, daily, setDaily, children, side }: { meta: Mode; daily?: boolean; setDaily?: (d: boolean) => void; children: ReactNode; side?: ReactNode }) {
  const [help, setHelp] = useState(false);
  const st = statOf(meta.key);
  return (
    <section className="mx-auto max-w-5xl px-4 pb-20 pt-6 sm:pt-10">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl">
          <h1 className="text-5xl leading-none sm:text-6xl">{meta.name}</h1>
          <p className="mt-2 text-lg text-white/90">{meta.text}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {setDaily && (
            <div className="flex border-2 border-white/45" role="tablist">
              {[true, false].map((d) => (
                <button key={String(d)} role="tab" aria-selected={daily === d} onClick={() => setDaily(d)} className={`flex items-center gap-2 px-3.5 py-2 font-semibold ${daily === d ? 'bg-white text-[#10243a]' : 'text-white hover:bg-white/10'}`} data-testid={d ? 'tab-daily' : 'tab-free'}>
                  {d ? <CalendarDays className="h-4 w-4" /> : <Loop className="h-4 w-4" />} {d ? (isArchive() ? formatDate(playKey()) : L('Défi du jour', 'Daily')) : L('Sans limite', 'Unlimited')}
                </button>
              ))}
            </div>
          )}
          <button className="es-onsea !px-3" onClick={() => setHelp(true)} aria-label={L('Règles du jeu', 'Rules')} title={L('Règles du jeu', 'Rules')}><HelpCircle className="h-5 w-5" /></button>
        </div>
      </header>
      {children}
      {setDaily && daily && !isArchive() && <p className="mt-6 text-center text-white/90">{L('Le même défi pour tout le monde. Prochain dans', 'The same challenge for everyone. Next one in')} <Countdown />{st.streak > 1 && L(`. Série en cours : ${st.streak} jours.`, `. Current streak: ${st.streak} days.`)}</p>}
      {side}
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}>
        <ul className="space-y-3 text-lg">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul>
      </Modal>
    </section>
  );
}
