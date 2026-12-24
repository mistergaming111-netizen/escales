import { AnimatePresence, motion } from 'framer-motion';
import { useEffect, useState } from 'react';
import { MODES } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { comboRate, onAftermath, type Aftermath } from '../lib/live';
import { season, seasonReady } from '../lib/season';
import { Token } from './Extras';

const QUEST = ['conquest', 'france', 'nature', 'duel'];
/** Après une partie : une carte d'embarquement avec la série de victoires et la récolte de saison. */
export function LiveToast({ go }: { go: (to: string) => void }) {
  const [a, setA] = useState<(Aftermath & { gift: boolean }) | null>(null);
  useEffect(() => {
    let t = 0;
    const off = onAftermath((x) => {
      const gift = seasonReady() > 0;
      // Les épreuves de carte s'enchaînent vite : on n'y montre que les vraies bonnes nouvelles.
      if (QUEST.includes(x.mode) ? !(x.combo > 1 && x.combo % 5 === 0) : x.combo < 2 && !gift && !season()) return;
      window.clearTimeout(t);
      t = window.setTimeout(() => { setA({ ...x, gift }); t = window.setTimeout(() => setA(null), 6000); }, 900);
    });
    return () => (off(), window.clearTimeout(t));
  }, []);
  // Dès que le joueur reprend la main ailleurs, la bulle s'efface : elle ne doit jamais cacher une réponse.
  useEffect(() => {
    if (!a) return;
    const off = (e: PointerEvent) => { if (!(e.target as Element).closest?.('[data-testid=live-toast]')) setA(null); };
    const t = window.setTimeout(() => window.addEventListener('pointerdown', off), 300);
    return () => (window.clearTimeout(t), window.removeEventListener('pointerdown', off));
  }, [a]);
  const s = season();
  return (
    <AnimatePresence>
      {a && (
        <motion.div key="t" initial={{ x: -420 }} animate={{ x: 0 }} exit={{ x: -420 }} transition={{ type: 'spring', stiffness: 260, damping: 28 }} className="fixed bottom-24 left-3 z-[70] w-[min(340px,calc(100vw-24px))] sm:bottom-6" aria-live="polite" data-testid="live-toast">
          <button className="flex w-full items-stretch border-2 border-[#10243a] bg-paper text-left text-ink" onClick={() => (sfx.paper(), setA(null), a.gift && go(''))}>
            <span className="flex-1 p-3">
              <b className="block font-head text-2xl leading-none">{a.combo > 1 ? L(`${a.combo} victoires d’affilée`, `${a.combo} wins in a row`) : a.won ? L('Partie gagnée', 'Game won') : MODES.find((m) => m.key === a.mode)?.name}</b>
              <span className="mt-1.5 block leading-snug text-ink-2">{a.bonus > 0 ? L(`+${a.bonus} miles de bonus, soit ${Math.round(comboRate(a.combo) * 100)} % en plus.`, `+${a.bonus} bonus miles, ${Math.round(comboRate(a.combo) * 100)}% extra.`) : a.won ? L('Gagne la suivante pour lancer une série.', 'Win the next one to start a streak.') : L('Une nouvelle série commence à la prochaine victoire.', 'A new streak starts with your next win.')}{a.gift && ` ${L('Un cadeau de saison t’attend.', 'A seasonal gift is waiting.')}`}</span>
            </span>
            {s && <span className="flex w-20 shrink-0 flex-col items-center justify-center gap-1 border-l-2 border-dashed border-ink-3 bg-paper-2"><Token id={s.id} className="h-9 w-9" /><b className="font-gauge">+{(a.won ? 2 : 1)}</b></span>}
          </button>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
