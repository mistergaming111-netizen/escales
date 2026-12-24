import { motion } from 'framer-motion';
import { ArrowUp, Check } from 'lucide-react';
import { useMemo } from 'react';
import { Frame } from '../components/Frame';
import { arc, Globe, Outline } from '../components/maps';
import { Flag, num, ResultCard, SearchBox } from '../components/ui';
import type { Mode } from '../data/modes';
import { useSession } from '../hooks/useSession';
import { sfx } from '../lib/audio';
import { L } from '../lib/i18n';
import { dailyRng, hashString, mulberry32, pick, shuffle } from '../lib/random';
import { unlock } from '../lib/storage';
import { bearing, BY_ID, COUNTRIES, distance, DRAWABLE, FAMOUS, flagUrl, gap, WITH_CAPITAL, zoneName, type Country } from '../lib/world';

interface S {
  guesses: string[];
  done: boolean;
  won: boolean;
}
const FRESH: S = { guesses: [], done: false, won: false };
/** Drapeaux presque identiques à un autre : jamais tirés. */
const TWINS = ['TCD', 'MCO', 'LUX'];

const POOL: Partial<Record<Mode['key'], Country[]>> = {
  outline: DRAWABLE.filter((c) => FAMOUS.includes(c) || c.area > 60_000),
  compass: COUNTRIES.filter((c) => c.area > 1000),
  pieces: COUNTRIES.filter((c) => !TWINS.includes(c.id)),
  identity: WITH_CAPITAL.filter((c) => c.pop > 400_000),
};
const km = (a: Country, b: Country) => distance(a.at, b.at);
const near = (d: number) => Math.max(0, Math.round((1 - d / 20037) * 100));

/** Du froid au brûlant. Le bleu est réservé à la mer. */
export function heat(d: number): string {
  if (d < 1) return '#c8161d';
  const t = Math.min(1, d / 9000) ** 0.55;
  const stops = [[226, 60, 40], [246, 150, 60], [255, 221, 140], [250, 246, 232]];
  const x = t * 3;
  const i = Math.min(2, Math.floor(x));
  return `rgb(${stops[i].map((v, k) => Math.round(v + (stops[i + 1][k] - v) * (x - i))).join(',')})`;
}

export function GuessMode({ meta }: { meta: Mode }) {
  const g = useSession<S>(meta.key, FRESH);
  const { s, setS } = g;
  const max = meta.key === 'compass' ? 15 : 6;
  const target = useMemo(() => pick(POOL[meta.key]!, g.daily ? dailyRng(meta.key) : Math.random), [meta.key, g.daily, g.run]);
  const misses = s.guesses.filter((x) => x !== target.id).length;
  const guess = (c: Country) => {
    if (s.done || s.guesses.includes(c.id)) return;
    const guesses = [...s.guesses, c.id];
    const won = c.id === target.id;
    const done = won || guesses.length >= max;
    setS({ guesses, done, won });
    if (!done) return meta.key === 'compass' && gap(c.id, target.id) < 900 ? sfx.stamp() : sfx.wrong();
    if (won && guesses.length === 1) unlock('two');
    g.finish({ won, points: score(won, guesses.length), found: won ? [target.id] : [], mark: 0 });
  };
  const score = (won: boolean, n: number) => (won ? (meta.key === 'compass' ? Math.max(30, 130 - n * 8) : Math.max(30, 140 - n * 18)) : 0);
  const grid = meta.key === 'compass'
    ? s.guesses.map((x) => { const d = x === target.id ? -1 : gap(x, target.id); return d < 0 ? '🟩' : d < 1000 ? '🟥' : d < 3000 ? '🟧' : d < 7000 ? '🟨' : '⬜'; }).join('')
    : s.guesses.map((x) => (x === target.id ? '🟩' : '⬛')).join('');

  return (
    <Frame meta={meta} daily={g.daily} setDaily={g.setDaily}>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.1fr_1fr]">
        <div>
          {meta.key === 'outline' && (
            <div className="es-stamp">
              <div className="flex aspect-square max-h-[56vh] w-full items-center justify-center bg-sea p-4"><Outline id={target.id} className="h-full w-full" fill={`var(--land-${hashString(target.id) % 5})`} /></div>
              {!s.done && misses >= 3 && <p className="px-3 py-2 text-lg"><b>{L('Continent :', 'Continent:')}</b> {zoneName(target.zone)}{misses >= 5 && <> <b className="ml-3">{L('Capitale :', 'Capital:')}</b> {target.capital}</>}</p>}
            </div>
          )}
          {meta.key === 'pieces' && <Pieces id={target.id} open={s.done ? 12 : 1 + misses * 2} />}
          {meta.key === 'identity' && <Sheet c={target} open={s.done ? 9 : 1 + misses} />}
          {meta.key === 'compass' && <Heat target={target} s={s} />}
        </div>
        <div className="space-y-3">
          {!s.done && <SearchBox onPick={guess} used={s.guesses} autoFocus />}
          {!s.done && <p className="font-semibold text-white" data-testid="tries">{L(`Essai ${s.guesses.length + 1} sur ${max}`, `Guess ${s.guesses.length + 1} of ${max}`)}</p>}
          {s.done && (
            <ResultCard won={s.won} country={target} title={s.won ? L(`Trouvé en ${s.guesses.length}`, `Found in ${s.guesses.length}`) : L('C’était ce pays', 'It was this country')} points={score(s.won, s.guesses.length)} name={meta.name} grid={grid} daily={g.daily} onNext={g.next}>
              <span className="inline-flex items-center gap-2"><Flag id={target.id} /> {target.name}, {L('capitale', 'capital')} {target.capital}</span>
            </ResultCard>
          )}
          <Trail list={s.guesses} target={target} hot={meta.key === 'compass'} />
        </div>
      </div>
    </Frame>
  );
}

/** Liste des essais : distance, direction, proximité. */
function Trail({ list, target, hot }: { list: string[]; target: Country; hot: boolean }) {
  const rows = list.map((id, i) => ({ c: BY_ID[id], i, d: hot ? gap(id, target.id) : km(BY_ID[id], target) }));
  const shown = hot ? [...rows].sort((a, b) => (a.c.id === target.id ? -1 : b.c.id === target.id ? 1 : a.d - b.d)) : [...rows].reverse();
  return (
    <ul className="space-y-1.5" data-testid="guesses">
      {shown.map(({ c, d, i }) => {
        const ok = c.id === target.id;
        return (
          <motion.li layout key={c.id} initial={i === list.length - 1 ? { opacity: 0, x: -24 } : false} animate={{ opacity: 1, x: 0 }} className={`flex items-center gap-3 px-3 py-2 ${ok ? 'bg-ok text-white' : 'bg-paper text-ink'}`}>
            {hot ? <span className="h-6 w-6 shrink-0 border-2 border-[#10243a]" style={{ background: ok ? '#fff' : heat(d) }} /> : <Flag id={c.id} />}
            <span className="min-w-0 flex-1 truncate text-lg font-semibold">{c.name}</span>
            {ok ? <Check className="h-6 w-6" /> : (
              <>
                <span className="font-gauge text-sm">{d < 1 ? L('voisin', 'neighbour') : `${num(d)} km`}</span>
                <ArrowUp className="h-6 w-6 shrink-0 text-stamp" style={{ transform: `rotate(${bearing(c.at, target.at)}deg)` }} aria-label={L(`cap ${Math.round(bearing(c.at, target.at))} degrés`, `heading ${Math.round(bearing(c.at, target.at))} degrees`)} />
                {!hot && <span className="w-11 text-right font-gauge text-sm">{near(d)}%</span>}
              </>
            )}
          </motion.li>
        );
      })}
    </ul>
  );
}

function Pieces({ id, open }: { id: string; open: number }) {
  const order = useMemo(() => shuffle(Array.from({ length: 12 }, (_, i) => i), mulberry32(hashString(`tuiles-${id}`))), [id]);
  return (
    <div className="es-stamp">
      <div className="relative aspect-[4/3] overflow-hidden bg-sea-deep">
        {/* L'image n'est jamais posée entière tant que des cases restent fermées. */}
        <div className="grid h-full w-full grid-cols-4 grid-rows-3">
          {order.map((_, i) => {
            const shown = order.indexOf(i) < open;
            return (
              <div key={`${id}-${i}`} className="relative border border-white/25 bg-sea" data-open={shown}>
                {shown && <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.4 }} className="absolute -inset-px" style={{ backgroundImage: `url("${flagUrl(id)}")`, backgroundSize: '400% 300%', backgroundPosition: `${((i % 4) / 3) * 100}% ${(Math.floor(i / 4) / 2) * 100}%` }} />}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}

function Sheet({ c, open }: { c: Country; open: number }) {
  const rows: [string, React.ReactNode][] = [
    [L('Superficie', 'Area'), `${num(c.area)} km²`],
    [L('Population', 'Population'), num(c.pop)],
    [L('Région', 'Region'), c.sub],
    [L('Monnaie', 'Currency'), c.currencies.join(', ')],
    [L('Langues', 'Languages'), c.languages.slice(0, 5).join(', ')],
    [L('Capitale', 'Capital'), c.capital],
  ];
  return (
    <div className="es-sheet p-5">
      <h2 className="border-b-2 border-ink pb-2 text-3xl">{L('Pays inconnu', 'Unknown country')}</h2>
      <dl>
        {rows.map(([k, v], i) => (
          <div key={k} className="flex items-center gap-4 border-b-2 border-ink-3 py-3">
            <dt className="w-28 shrink-0 text-ink-2">{k}</dt>
            <dd className="min-w-0 flex-1 text-lg font-semibold">{i < open ? <motion.span initial={{ opacity: 0 }} animate={{ opacity: 1 }}>{v}</motion.span> : <span className="block h-6 bg-ink" aria-label={L('Caché', 'Hidden')} />}</dd>
          </div>
        ))}
      </dl>
    </div>
  );
}

function Heat({ target, s }: { target: Country; s: S }) {
  const tints = useMemo(() => Object.fromEntries(s.guesses.map((x) => [x, x === target.id ? '#1f8a4c' : heat(gap(x, target.id))])), [s.guesses, target]);
  const fill = useMemo(() => (id: string) => tints[id] ?? (s.done && id === target.id ? '#1f8a4c' : '#fff'), [tints, s.done, target]);
  const last = s.done ? target.id : s.guesses[s.guesses.length - 1];
  const focus = useMemo<[number, number] | null>(() => (last ? [BY_ID[last].at[1], BY_ID[last].at[0]] : null), [last]);
  const path = useMemo(() => (s.done && s.guesses.length > 1 ? arc(s.guesses[s.guesses.length - 2], target.id) : undefined), [s, target]);
  return <Globe fill={fill} focus={focus} path={path} spin={s.guesses.length ? 0 : 0.12} className="mx-auto max-w-[520px]" />;
}
