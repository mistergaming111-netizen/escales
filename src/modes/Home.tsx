import { useMemo } from 'react';
import { motion } from 'framer-motion';
import { Flame } from '../components/Days';
import { Art } from '../components/Art';
import { Extras } from '../components/Extras';
import { Globe } from '../components/maps';
import { Postmark } from '../components/ui';
import { GROUPS, MODES, type Mode } from '../data/modes';
import { sfx } from '../lib/audio';
import { income, lands, levelOf, reserve } from '../lib/conquest';
import { L } from '../lib/i18n';
import { formatDate, pick, todayKey } from '../lib/random';
import { have as stamps, STAMPS } from '../lib/stamps';
import { DAILY, statOf, streak, dailyDone, deskNews, miles, rank, read, useStore, visas, todayTasks, mail, flight } from '../lib/storage';
import { num } from '../components/ui';

export function Home({ go }: { go: (to: string) => void }) {
  useStore(20_000);
  const done = DAILY.filter((k) => dailyDone(k)).length;
  const next = MODES.find((m) => m.daily && !dailyDone(m.key));
  const have = visas();
  const n = Object.keys(have).length;
  const fill = useMemo(() => (n ? (id: string) => (have[id] ? undefined : '#fbf7ea') : undefined), [n]); // eslint-disable-line react-hooks/exhaustive-deps
  const f = flight();
  const own = lands();
  const land = Object.keys(own).length;
  const gold = Object.values(own).filter((l) => levelOf(l) === 3).length;
  const cities = Object.values(own).reduce((a, l) => a + l.c.length, 0);
  const flame = streak();
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="mx-auto grid max-w-6xl grid-cols-1 items-center px-4 md:grid-cols-[1fr_1.05fr]">
          <div className="relative z-10 pt-10 text-white md:py-20">
            <h1 className="text-[clamp(4.5rem,15vw,10rem)] leading-[0.8] tracking-[-0.02em]">{L('Escales', 'Stopovers')}</h1>
            <p className="mt-6 max-w-md text-xl leading-relaxed">{L('Un monde à sortir du brouillard, vingt-six jeux pour l’apprendre. Chaque pays trouvé vaut un visa dans ton passeport.', 'A world to bring out of the fog, twenty-six games to learn it. Every country you find earns a visa in your passport.')}</p>
            <div className="mt-7 flex flex-wrap items-center gap-4">
              <button className="es-btn !px-7 !py-3.5 !text-2xl" onClick={() => go(next?.route ?? 'tour-du-monde')} data-testid="start">{next ? (done ? L(`Continuer : ${next.name}`, `Continue: ${next.name}`) : L('Commencer le défi du jour', 'Start today’s challenge')) : L('Faire un tour du monde', 'Take a world tour')}</button>
              <button className="es-onsea !py-3 !text-lg" onClick={() => go('conquete')} data-testid="to-conquest">{land ? L('Reprendre ma conquête', 'Resume my conquest') : L('Partir à la conquête', 'Start the conquest')}</button>
            </div>
            <p className="mt-5 text-white/90">{L(`${done} ${done > 1 ? 'défis terminés' : 'défi terminé'} aujourd’hui sur ${DAILY.length}`, `${done} of ${DAILY.length} challenges done today`)}{n > 0 && L(`, ${n} visas sur 197`, `, ${n} of 197 visas`)}</p>
          </div>
          <div className="relative -mb-24 mt-4 md:-mr-40 md:mb-0 md:mt-0"><Globe spin={0.14} fill={fill} /></div>
        </div>
      </section>

      <div className="relative z-10 mx-auto max-w-6xl space-y-12 px-4 pb-20 pt-8 md:pt-4">
        {land > 0 && (
          <button onClick={() => go('conquete')} className="es-sheet flex w-full flex-wrap items-center gap-x-8 gap-y-2 p-5 text-left hover:bg-paper-2" data-testid="land-band">
            <span className="flex-1 basis-60"><span className="block font-head text-4xl font-extrabold leading-none">{L('Ma conquête', 'My conquest')}</span><span className="mt-3 block h-4 border-2 border-ink bg-paper-3"><span className="block h-full bg-[#7cc576]" style={{ width: `${(land / 197) * 100}%` }} /></span></span>
            {([[land, L('pays', land === 1 ? 'country' : 'countries')], [gold, L('en or', 'gold')], [cities, L('villes', 'cities')], [`${stamps()}/${STAMPS.length}`, L('timbres', 'stamps')]] as const).map(([v, t]) => <span key={t}><span className="block font-gauge text-2xl font-bold">{v}</span><span className="text-ink-2">{t}</span></span>)}
            {income() > 0 && reserve() >= 1 && <span className="bg-stamp px-3 py-1 font-semibold text-white">{L(`${num(reserve() - 0.5)} miles à récolter`, `${num(reserve() - 0.5)} miles to collect`)}</span>}
          </button>
        )}
        <button onClick={() => go('comptoir')} className="es-sheet flex w-full flex-wrap items-center gap-x-8 gap-y-2 p-5 text-left hover:bg-paper-2" data-testid="desk-band">
          <span className="flex items-center gap-1"><Flame n={flame} className="h-14 w-12" /><span className="font-gauge text-2xl font-bold">{flame}</span></span>
          <span className="flex-1 basis-60"><span className="block font-head text-4xl font-extrabold leading-none">{L('Le comptoir', 'The travel desk')}</span><span className="mt-1 block text-lg text-ink-2">{f ? (f.back <= Date.now() ? L('Ton avion vient de se poser.', 'Your plane has just landed.') : L('Ton avion est en vol.', 'Your plane is in the air.')) : mail().open ? L('Ton avion attend une destination.', 'Your plane is waiting for a destination.') : L('Du courrier t’attend, avec des miles dedans.', 'There’s mail for you, with miles inside.')}</span></span>
          <span><span className="block font-gauge text-2xl font-bold">{num(miles())}</span><span className="text-ink-2">miles</span></span>
          <span><span className="block font-gauge text-2xl font-bold">{todayTasks().filter((t) => t.got >= t.goal).length}/3</span><span className="text-ink-2">{L('missions du jour', 'missions today')}</span></span>
          {deskNews() > 0 && <span className="bg-stamp px-3 py-1 font-semibold text-white">{L(`${deskNews()} à récupérer`, `${deskNews()} to collect`)}</span>}
        </button>
        <Extras go={go} />
        <Favourites go={go} />
        {GROUPS.map((gr) => (
          <section key={gr.id}>
            <h2 className="mb-4 text-4xl text-white">{gr.name}</h2>
            <div className={`grid grid-cols-2 gap-3 sm:gap-5 ${gr.id !== 'map' && gr.id !== 'fun' ? 'lg:grid-cols-4' : 'sm:grid-cols-3'}`}>
              {MODES.filter((m) => m.group === gr.id).map((m) => <Tile key={m.key} m={m} go={go} />)}
            </div>
          </section>
        ))}
        <p className="text-center text-white/90">{L(`Rang actuel : ${rank().name}.`, `Current rank: ${rank().name}.`)} {read('flown', 0) > 0 && L(`${read('flown', 0)} vols terminés.`, `${read('flown', 0)} flights completed.`)}</p>
      </div>
    </>
  );
}

/** Les jeux les plus joués, à portée de main. */
function Favourites({ go }: { go: (to: string) => void }) {
  const n = (m: Mode) => statOf(m.key).played;
  const list = MODES.filter(n).sort((a, b) => n(b) - n(a)).slice(0, 4);
  if (list.length < 2) return null;
  const todo = MODES.filter((m) => m.daily && !dailyDone(m.key));
  return (
    <section data-testid="favs">
      <div className="mb-4 flex items-end justify-between gap-4"><h2 className="text-4xl text-white">{L('Tes favoris', 'Your favourites')}</h2><button className="es-onsea" onClick={() => (sfx.paper(), go(pick(todo.length ? todo : MODES).route))} data-testid="random">{L('Au hasard', 'Surprise me')}</button></div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {list.map((m) => (
          <button key={m.key} onClick={() => (sfx.paper(), go(m.route))} className="es-sheet flex items-center gap-3 p-2.5 text-left hover:bg-paper-2">
            <span className="h-14 w-20 shrink-0 overflow-hidden p-1" style={{ background: 'rgb(var(--sea-light) / .55)' }}><Art mode={m.key} /></span>
            <span className="min-w-0"><b className="block font-head text-xl font-extrabold leading-none">{m.name}</b><span className="mt-1 block text-ink-2">{m.daily && !dailyDone(m.key) ? L('Défi à faire', 'Challenge ready') : L(`${n(m)} ${n(m) > 1 ? 'parties' : 'partie'}`, `${n(m)} ${n(m) > 1 ? 'games' : 'game'}`)}</span></span>
          </button>
        ))}
      </div>
    </section>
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
