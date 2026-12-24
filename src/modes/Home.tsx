import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Art } from '../components/Art';
import { Globe } from '../components/maps';
import { Postmark } from '../components/ui';
import { GROUPS, MODES, type Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { formatDate, todayKey } from '../lib/random';
import { DAILY, dailyDone, deskNews, miles, rank, read, useStore, visas, todayTasks, mail, flight } from '../lib/storage';
import { num } from '../components/ui';

export function Home({ go }: { go: (to: string) => void }) {
  useStore(20_000);
  const done = DAILY.filter((k) => dailyDone(k)).length;
  const next = MODES.find((m) => m.daily && !dailyDone(m.key));
  const have = visas();
  const n = Object.keys(have).length;
  const fill = useMemo(() => (n ? (id: string) => (have[id] ? undefined : '#fbf7ea') : undefined), [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = flight();
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center px-4 md:grid-cols-[1fr_1.05fr]">
          <div className="relative z-10 pt-10 text-white md:py-20">
            <h1 className="text-[clamp(4.5rem,15vw,10rem)] leading-[0.8] tracking-[-0.02em]">{L('Escales', 'Stopovers')}</h1>
            <p className="mt-6 max-w-md text-xl leading-relaxed">{L('Quatorze jeux pour apprendre la carte du monde. Chaque pays trouvé vaut un visa dans ton passeport.', 'Fourteen games to learn the map of the world. Every country you find earns a visa in your passport.')}</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button className="es-btn !px-7 !py-3.5 !text-2xl" onClick={() => go(next?.route ?? 'tour-du-monde')} data-testid="start">{next ? (done ? L(`Continuer : ${next.name}`, `Continue: ${next.name}`) : L('Commencer le défi du jour', 'Start today’s challenge')) : L('Faire un tour du monde', 'Take a world tour')}</button>
              <button className="es-onsea !py-3 !text-lg" onClick={() => go('passeport')}>{L('Ouvrir mon passeport', 'Open my passport')}</button>
            </div>
            <p className="mt-5 text-white/90">{L(`${done} défis sur ${DAILY.length} terminés aujourd’hui`, `${done} of ${DAILY.length} challenges done today`)}{n > 0 && L(`, ${n} visas sur 197`, `, ${n} of 197 visas`)}</p>
          </div>
          <div className="relative -mb-24 mt-4 md:-mr-40 md:mb-0 md:mt-0"><Globe spin={0.14} fill={fill} /></div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-8 md:pt-4">
        <button onClick={() => go('comptoir')} className="es-sheet flex w-full flex-wrap items-center gap-x-8 gap-y-2 p-5 text-left hover:bg-paper-2" data-testid="desk-band">
          <span className="flex-1 basis-60"><span className="block font-head text-4xl font-extrabold leading-none">{L('Le comptoir', 'The travel desk')}</span><span className="mt-1 block text-lg text-ink-2">{f ? (f.back <= Date.now() ? L('Ton avion vient de se poser.', 'Your plane has just landed.') : L('Ton avion est en vol.', 'Your plane is in the air.')) : mail().open ? L('Ton avion attend une destination.', 'Your plane is waiting for a destination.') : L('Du courrier t’attend, avec des miles dedans.', 'There’s mail for you, with miles inside.')}</span></span>
          <span><span className="block font-gauge text-2xl font-bold">{num(miles())}</span><span className="text-ink-2">miles</span></span>
          <span><span className="block font-gauge text-2xl font-bold">{todayTasks().filter((t) => t.got >= t.goal).length}/3</span><span className="text-ink-2">{L('missions du jour', 'missions today')}</span></span>
          {deskNews() > 0 && <span className="bg-stamp px-3 py-1 font-semibold text-white">{L(`${deskNews()} à récupérer`, `${deskNews()} to collect`)}</span>}
        </button>
        {GROUPS.map((gr) => (
          <section key={gr.id}>
            <h2 className="mb-4 text-4xl text-white">{gr.name}</h2>
            <div className={`grid grid-cols-2 gap-3 sm:gap-5 ${gr.id === 'guess' || gr.id === 'quiz' ? 'lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
              {MODES.filter((m) => m.group === gr.id).map((m) => <Tile key={m.key} m={m} go={go} />)}
            </div>
          </section>
        ))}
        <p className="text-center text-white/90">{L(`Rang actuel : ${rank().name}.`, `Current rank: ${rank().name}.`)} {read('flown', 0) > 0 && L(`${read('flown', 0)} vols terminés.`, `${read('flown', 0)} flights completed.`)}</p>
      </div>
    </>
  );
}

function Tile({ m, go }: { m: Mode; go: (to: string) => void }) {
  const done = m.daily && dailyDone(m.key);
  return (
    <motion.button whileHover={{ y: -5, rotate: -0.6 }} whileTap={{ scale: 0.98 }} onClick={() => (sfx.paper(), go(m.route))} className="es-stamp relative flex flex-col text-left" data-testid={`tile-${m.key}`}>
      <span className="relative block aspect-[16/10] w-full overflow-hidden p-2" style={{ background: 'rgb(var(--sea-light) / .55)' }}><Art mode={m.key} /></span>
      <span className="flex-1 px-1.5 pb-1 pt-2.5">
        <span className="block font-head text-2xl font-extrabold leading-none sm:text-[1.75rem]">{m.name}</span>
        <span className="mt-1.5 block leading-snug text-ink-2">{m.text}</span>
      </span>
      {/* Timbre oblitéré : le défi du jour est fait. */}
      {done && <span className="pointer-events-none absolute right-3 top-3"><Postmark top={L('Défi fait', 'Done')} main={formatDate(todayKey()).slice(0, 5)} size={96} /></span>}
    </motion.button>
  );
}
