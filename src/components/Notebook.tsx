import { useState } from 'react';
import type { Topic } from '../data/culture';
import { sfx } from '../lib/audio';
import { notes, things } from '../lib/culture';
import { L } from '../lib/i18n';
import { BY_ID } from '../lib/world';
import { Flag } from './ui';

/** Ce que le joueur a déjà reconnu, à relire sous le jeu. */
export function Notebook({ topic }: { topic: Topic }) {
  const [open, setOpen] = useState<string | null>(null);
  const have = notes();
  const list = things(topic);
  const got = list.filter((t) => have.includes(t.id));
  const cur = got.find((t) => t.id === open);
  return (
    <div className="es-sheet mt-10 p-5" data-testid="notebook">
      <div className="flex items-baseline justify-between gap-4"><h2 className="text-3xl">{L('Mon carnet', 'My notebook')}</h2><span className="font-gauge">{got.length}/{list.length}</span></div>
      <div className="mt-2 h-2.5 bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${(got.length / list.length) * 100}%` }} /></div>
      {got.length === 0 ? <p className="mt-4 text-lg text-ink-2">{L('Chaque bonne réponse s’écrit ici, avec son histoire.', 'Every right answer is written here, with its story.')}</p> : (
        <>
          <ul className="mt-4 flex flex-wrap gap-2">{got.map((t) => <li key={t.id}><button aria-pressed={open === t.id} onClick={() => (sfx.paper(), setOpen(open === t.id ? null : t.id))} className={`flex items-center gap-2 border-2 px-3 py-1.5 text-left font-semibold ${open === t.id ? 'border-ink bg-paper-2' : 'border-ink-3 hover:border-ink'}`}><Flag id={t.of} className="h-5 w-7 shrink-0" /> {t.name}</button></li>)}</ul>
          {cur && <p className="mt-4 bg-paper-2 p-4 text-lg"><b>{cur.name}, {BY_ID[cur.of].name}.</b> {cur.why}</p>}
        </>
      )}
    </div>
  );
}
