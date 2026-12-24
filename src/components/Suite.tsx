import { useState } from 'react';
import { MODES, type Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { shuffle } from '../lib/random';
import { dailyDone, statOf } from '../lib/storage';
import { nextLeg } from '../lib/quad';

const todo = (m: Mode) => !!m.daily && !dailyDone(m.key);

/** Après une partie : un défi du jour encore à faire, et un jeu peu joué. */
export function Suite() {
  const leg = nextLeg();
  const [two] = useState(() => {
    const here = window.location.hash.replace(/^#\/?/, '').split(/[?/]/)[0];
    const n = (m: Mode) => statOf(m.key).played;
    const open = (m: Mode) => m.group !== 'quest';
    const rest = shuffle(MODES.filter((m) => m.route !== here && open(m)));
    const a = rest.find(todo);
    const b = rest.filter((m) => m !== a).sort((x, y) => n(x) - n(y))[0];
    return [a, b].filter((m): m is NonNullable<typeof m> => !!m);
  });
  return (
    <div className="flex flex-wrap items-center justify-center gap-2.5 border-t-2 border-ink-3 px-4 py-3 sm:justify-start" data-testid="suite">
      <span className="text-ink-2">{L('Et maintenant ?', 'What next?')}</span>
      {two.map((m) => (
        <button key={m.route} className="border-2 border-ink-3 bg-paper-2 px-3 py-1.5 font-semibold hover:border-ink" onClick={() => { sfx.click(); window.location.hash = `/${m.route}`; }}>
          {m.name}{todo(m) && <span className="font-normal opacity-80"> ({L('défi', 'daily')})</span>}
        </button>
      ))}
      {leg && <a href={leg.url} className="basis-full font-semibold underline underline-offset-4" data-testid="quad">{L(`Quadruplé du jour, ${leg.done} sur 4 : ${leg.name}, dans ${leg.game}`, `Today’s grand slam, ${leg.done} of 4: ${leg.name}, in ${leg.game}`)}</a>}
    </div>
  );
}
