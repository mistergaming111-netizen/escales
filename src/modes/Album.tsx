import { AnimatePresence, motion } from 'framer-motion';
import { Check, Mail } from 'lucide-react';
import { memo, useState } from 'react';
import { Outline } from '../components/maps';
import { MonumentArt, MonumentPuzzle } from '../components/Monuments';
import { Modal, num } from '../components/ui';
import { MONUMENTS, PIECES, type Monument } from '../data/monuments';
import { sfx } from '../lib/audio';
import { built, lands, pieces, site } from '../lib/conquest';
import { L } from '../lib/i18n';
import { hashString } from '../lib/random';
import { album, cost, have, openPack, packs, PACKS, RARITY, SERIES, STAMPS, type Pack, type Pull, type Stamp } from '../lib/stamps';
import { miles, useStore, write } from '../lib/storage';
import { BY_ID } from '../lib/world';

type Go = (to: string) => void;
const DUO = [['#f8e2ae', '#c8502e'], ['#cfe6f4', '#1b6ca8'], ['#d9ecc4', '#2f7a4f'], ['#f9d3d6', '#a32e4c'], ['#e4daf4', '#5b3f96'], ['#ffd9a8', '#8a4b12']];
const INK = '#10243a';
const plane = (body: string, wing: string) => (
  <g stroke={INK} strokeWidth="1.400" strokeLinejoin="round">
    <path d="M14 50c14-6 36-7 48-3l6-9h4l-2 14c-14 8-40 8-56 2z" fill={body} /><path d="M22 36h34l3 4H25zM20 58h36l3 4H23z" fill={wing} /><path d="M28 40l-2 18M50 40l2 18M39 40v18" /><path d="M13 40v22" strokeWidth="2.400" /><path d="M30 62l-3 8M44 62l3 8" /><circle cx="27" cy="72" r="3" fill={INK} /><circle cx="47" cy="72" r="3" fill={INK} />
  </g>
);
/** Timbre de collection : dentelé, gravé, avec sa valeur. */
export const StampArt = memo(function StampArt({ s, className = '' }: { s: Stamp; className?: string }) {
  const [bg, fg] = DUO[hashString(s.ref) % DUO.length];
  const legend = s.rarity === 'legend';
  const cut = s.ref === 'cut';
  const gold = s.ref === 'proof';
  return (
    <div className={`relative ${cut ? 'bg-white p-2.5' : 'es-stamp'} ${className}`} style={{ '--face': '#fffdf6', '--r': '3.5px' } as React.CSSProperties}>
      <svg viewBox="0 0 80 100" className="block w-full" role="img" aria-label={s.name}>
        <path d="M0 0h80v100H0z" fill={gold ? '#e8b63a' : s.ref === 'blank' ? '#fffdf6' : bg} />
        {s.kind !== 'monu' && Array.from({ length: 13 }, (_, i) => <path key={i} d={`M0 ${8 + i * 6.200}h80`} stroke={gold ? '#c48f1c' : fg} strokeOpacity=".22" strokeWidth="1" />)}
        {s.kind === 'shape' && <svg x="8" y="14" width="64" height="64"><Outline id={s.ref} className="h-full w-full" fill={fg} /></svg>}
        {s.kind === 'monu' && <svg x="0" y="0" width="80" height="80"><MonumentArt id={s.ref} className="h-full w-full" /></svg>}
        {s.ref === 'flip' && <g transform="rotate(180 40 50)">{plane('#d63020', '#1b6ca8')}</g>}
        {s.ref === 'double' && <><g opacity=".45" transform="translate(7 -9) rotate(5 40 50)">{plane('#1b6ca8', '#1b6ca8')}</g>{plane('#1b6ca8', '#cfe6f4')}</>}
        {s.ref === 'shift' && <><g transform="translate(-6 5)"><path d="M14 50c14-6 36-7 48-3l6-9h4l-2 14c-14 8-40 8-56 2z" fill="#d63020" /><path d="M22 36h34l3 4H25zM20 58h36l3 4H23z" fill="#ffc93c" /></g>{plane('none', 'none')}</>}
        {s.ref === 'blank' && plane('none', 'none')}
        {cut && plane('#2f7a4f', '#ffc93c')}
        {gold && plane('#fff1b8', '#fff1b8')}
        <path d="M0 80h80v20H0z" fill={gold ? '#a87412' : s.kind === 'shape' ? fg : INK} />
        <text x="4" y="93" fontFamily="'Barlow Condensed'" fontWeight="700" fontSize={Math.min(9.500, 96 / Math.max(9, s.name.length) * 1.250)} fill="#fff">{s.name}</text>
        <g><rect x="55" y="4" width="21" height="11" fill={INK} /><text x="65.500" y="12.300" textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="9" fill="#fff">{s.face}</text></g>
        {s.rarity !== 'common' && <rect x="1.500" y="1.500" width="77" height="97" fill="none" stroke={legend ? '#ffc93c' : '#fff'} strokeWidth={legend ? 3 : 1.600} />}
      </svg>
    </div>
  );
});
const Blank = ({ s }: { s: Stamp }) => <div className="flex aspect-[4/5] flex-col items-center justify-center border-2 border-dashed border-ink-3 p-1 text-center text-ink-2" title={RARITY[s.rarity].name}><span className="font-head text-3xl font-extrabold leading-none">?</span><span className="mt-1 text-sm">{RARITY[s.rarity].name}</span></div>;

export function Album({ go }: { go: Go }) {
  useStore();
  const [tab, setTab] = useState<'stamps' | 'monu'>('stamps');
  const [open, setOpen] = useState<{ p: Pack; pulls: Pull[]; series: string[] } | null>(null);
  const [look, setLook] = useState<Stamp | null>(null);
  const [sight, setSight] = useState<Monument | null>(null);
  const book = album();
  const bag = packs();
  const n = have();
  const show = (p: Pack) => {
    const r = openPack(p);
    if (r) (sfx.paper(), setOpen({ p, ...r }));
  };
  const finished = MONUMENTS.filter((m) => built(m.id)).length;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl"><h1 className="text-6xl leading-none sm:text-7xl">Album</h1><p className="mt-2 text-lg text-white/90">{L('Des timbres à trouver dans les pochettes, et des monuments à bâtir morceau par morceau.', 'Stamps to find in packets, and monuments to build piece by piece.')}</p></div>
        <p className="bg-paper px-5 py-2.5 text-ink" data-testid="miles"><b className="font-gauge text-2xl">{num(miles())}</b> miles</p>
      </header>
      <div className="mb-6 flex border-2 border-white/45 sm:inline-flex" role="tablist">
        {([['stamps', L(`Timbres, ${n}/${STAMPS.length}`, `Stamps, ${n}/${STAMPS.length}`)], ['monu', L(`Monuments, ${finished}/${MONUMENTS.length}`, `Monuments, ${finished}/${MONUMENTS.length}`)]] as const).map(([k, t]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => (sfx.paper(), setTab(k))} className={`flex-1 whitespace-nowrap px-3 py-2.5 text-lg font-semibold sm:px-6 ${tab === k ? 'bg-white text-[#10243a]' : 'text-white hover:bg-white/10'}`} data-testid={`tab-${k}`}>{t}</button>)}
      </div>

      {tab === 'stamps' ? (
        <>
          <ul className="mb-8 grid grid-cols-1 gap-4 md:grid-cols-2">
            {PACKS.filter((p) => p.price || bag[p.id]).map((p) => (
              <li key={p.id} className="es-sheet flex gap-5 p-5" data-testid={`pack-${p.id}`}>
                <Envelope id={p.id} className="h-28 w-36 shrink-0" />
                <div className="flex min-w-0 flex-1 flex-col">
                  <h2 className="text-3xl leading-none">{p.name}</h2>
                  <p className="mb-3 mt-1.5 text-ink-2">{L(`${p.size} timbres.`, `${p.size} stamps.`)} {p.sure === 'rare' ? L('Au moins un rare. ', 'At least one rare. ') : p.sure ? L('Un légendaire garanti. ', 'One legendary guaranteed. ') : ''}{L(`Chances par timbre : rare ${p.rare} %, légendaire ${p.legend} %.`, `Odds per stamp: rare ${p.rare}%, legendary ${p.legend}%.`)}</p>
                  <button className="es-btn mt-auto self-start !py-1.5" disabled={!bag[p.id] && (!p.price || miles() < cost(p))} onClick={() => show(p)} data-testid={`open-${p.id}`}>{bag[p.id] ? L(`Ouvrir, ${bag[p.id]} en réserve`, `Open, ${bag[p.id]} in stock`) : `${num(cost(p))} miles`}</button>
                </div>
              </li>
            ))}
          </ul>
          <div className="space-y-5">
            {SERIES.map((s) => {
              const list = STAMPS.filter((x) => x.serie === s.id);
              const got = list.filter((x) => book[x.id]).length;
              return (
                <section key={s.id} className="es-sheet p-5">
                  <div className="mb-4 flex flex-wrap items-baseline justify-between gap-x-4"><h2 className="text-3xl">{s.name}</h2><p className="text-lg text-ink-2">{got === list.length ? <span className="flex items-center gap-1.5 font-semibold text-ok"><Check className="h-5 w-5" /> {L('Série complète', 'Series complete')}</span> : <><b className="font-gauge">{got}/{list.length}</b> {L(`Série complète : ${num(s.pay)} miles`, `Full series: ${num(s.pay)} miles`)}</>}</p></div>
                  <ul className="grid grid-cols-4 gap-2 sm:grid-cols-6 sm:gap-3 lg:grid-cols-8">{list.map((x) => <li key={x.id}>{book[x.id] ? <button className="relative block w-full transition-transform hover:-translate-y-1" onClick={() => (sfx.paper(), setLook(x))} aria-label={x.name} data-testid="stamp"><StampArt s={x} />{book[x.id] > 1 && <span className="absolute -right-1 -top-1 bg-stamp px-1.5 font-gauge text-xs text-white">×{book[x.id]}</span>}</button> : <Blank s={x} />}</li>)}</ul>
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-5 lg:grid-cols-4">
          {MONUMENTS.map((m) => {
            const mine = !!lands()[m.id];
            const got = pieces()[m.id] ?? [];
            const on = site() === m.id;
            return (
              <li key={m.id} className="es-stamp" data-testid={`monu-${m.id}`}>
                <button className="block w-full" onClick={() => (sfx.paper(), setSight(m))} aria-label={m.name}><MonumentPuzzle id={m.id} got={got} className="block w-full" /></button>
                <div className="px-1 pt-2"><h2 className="text-xl leading-tight sm:text-2xl">{m.name}</h2><p className="text-ink-2">{built(m.id) ? `${m.place}, ${BY_ID[m.id].name}` : !mine ? L(`À conquérir d’abord : ${BY_ID[m.id].name}`, `Conquer first: ${BY_ID[m.id].name}`) : on ? L(`Chantier en cours, ${got.length}/${PIECES}`, `Building now, ${got.length}/${PIECES}`) : `${got.length}/${PIECES}`}</p>{mine && !on && !built(m.id) && <button className="mt-1 font-semibold underline underline-offset-4" onClick={() => (sfx.click(), write('site', m.id))}>{L('Travailler dessus', 'Work on it')}</button>}</div>
              </li>
            );
          })}
        </ul>
      )}
      {!Object.keys(lands()).length && tab === 'monu' && <p className="mt-6 text-center text-lg text-white">{L('Les chantiers s’ouvrent dans les pays conquis.', 'Building sites open in conquered countries.')} <button className="font-semibold underline underline-offset-4" onClick={() => go('conquete')}>{L('Commencer la conquête', 'Start the conquest')}</button></p>}

      <Modal open={!!open} onClose={() => setOpen(null)} title={open?.p.name ?? ''} wide>{open && <Opening {...open} again={(open.p.price > 0 && miles() >= cost(open.p)) || packs()[open.p.id] > 0 ? () => show(open.p) : undefined} onClose={() => setOpen(null)} />}</Modal>
      <Modal open={!!look} onClose={() => setLook(null)} title={look?.name ?? ''}>{look && <div className="flex flex-col items-center gap-3 pb-2"><div className="bg-sea p-6"><StampArt s={look} className="w-56" /></div><p className="text-lg">{RARITY[look.rarity].name}, {L(`en ${album()[look.id]} exemplaire${album()[look.id] > 1 ? 's' : ''}`, `${album()[look.id]} owned`)}</p></div>}</Modal>
      <Modal open={!!sight} onClose={() => setSight(null)} title={sight?.name ?? ''}>{sight && <div><MonumentPuzzle id={sight.id} got={pieces()[sight.id] ?? []} className="block w-full" /><p className="mt-3 text-lg font-semibold">{sight.place}, {BY_ID[sight.id].name}</p><p className="mt-1 text-lg text-ink-2">{built(sight.id) ? sight.note : L('Gagne des parties pour le finir : son histoire apparaîtra ici.', 'Win games to finish it: its story will appear here.')}</p></div>}</Modal>
    </section>
  );
}

export function Envelope({ id, className = '' }: { id: string; className?: string }) {
  const [a, b] = id === 'plain' ? ['#d9b98a', '#c39f6b'] : id === 'fine' ? ['#fffdf6', '#e7ecf2'] : ['#2b3f73', '#1d2c55'];
  return (
    <svg viewBox="0 0 120 92" className={className} aria-hidden>
      <g stroke={INK} strokeWidth="2.500" strokeLinejoin="round"><path d="M5 12h110v72H5z" fill={a} />
        {id === 'fine' && <g stroke="none">{Array.from({ length: 11 }, (_, i) => <g key={i}><path d={`M${8 + i * 10} 13h5l-3 5h-5zM${8 + i * 10} 78h5l-3 5h-5z`} fill={i % 2 ? '#1b6ca8' : '#d63020'} /></g>)}</g>}
        <path d="M5 84 48 48M115 84 72 48" fill="none" /><path d="M5 12l55 44 55-44z" fill={b} /><circle cx="60" cy="52" r="11" fill={id === 'royal' ? '#ffc93c' : '#d63020'} /></g>
      <path d="M60 45l2 5h5l-4 3.300 1.600 5.200L60 55.300l-4.600 3.200L57 53.300 53 50h5z" fill={id === 'royal' ? '#8a5a08' : '#ffd8cf'} />
    </svg>
  );
}
/** On déchire l'enveloppe, puis on retourne les timbres un à un. */
function Opening({ p, pulls, series, again, onClose }: { p: Pack; pulls: Pull[]; series: string[]; again?: () => void; onClose: () => void }) {
  const [torn, setTorn] = useState<Pull[] | null>(null);
  const [seen, setSeen] = useState<number[]>([]);
  const ready = torn === pulls;
  const flip = (i: number) => {
    if (seen.includes(i)) return;
    const { stamp, fresh } = pulls[i];
    if (stamp.rarity === 'legend') sfx.legend();
    else if (stamp.rarity === 'rare') (sfx.stamp(), sfx.bell());
    else if (fresh) sfx.stamp();
    else sfx.paper();
    setSeen((s) => [...s, i]);
  };
  const tear = () => {
    sfx.tear();
    setSeen([]);
    window.setTimeout(() => setTorn(pulls), 260);
  };
  const all = ready && seen.length === pulls.length;
  const back = pulls.reduce((a, x) => a + x.swap, 0);
  return (
    <div className="flex min-h-[340px] flex-col items-center justify-center text-center" data-testid="opening">
      <AnimatePresence mode="wait">
        {!ready ? (
          <motion.button key="env" onClick={tear} initial={{ y: 30, opacity: 0 }} animate={{ y: 0, opacity: 1 }} exit={{ scale: 1.25, opacity: 0, rotate: -6 }} transition={{ duration: 0.22 }} whileHover={{ rotate: [0, -2, 2, 0] }} className="flex flex-col items-center gap-4" autoFocus data-testid="tear"><Envelope id={p.id} className="h-48 w-64" /><span className="es-btn">{L('Déchirer l’enveloppe', 'Tear it open')}</span></motion.button>
        ) : (
          <motion.div key="fan" initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="w-full">
            <div className="flex flex-wrap justify-center gap-3 bg-sea p-4 sm:gap-4 sm:p-6">
              {pulls.map((x, i) => {
                const on = seen.includes(i);
                return (
                  <motion.button key={i} initial={{ y: 60, opacity: 0, rotate: (i - 2) * 5 }} animate={{ y: 0, opacity: 1, rotate: on ? 0 : (i - (pulls.length - 1) / 2) * 3 }} transition={{ delay: on ? 0 : i * 0.07 }} onClick={() => flip(i)} className="w-[29%] max-w-[118px]" aria-label={on ? x.stamp.name : L('Retourner le timbre', 'Turn the stamp over')} data-testid="pull">
                    {on ? <span className="es-pop block"><StampArt s={x.stamp} /><span className={`mt-1 block px-1 text-sm font-semibold leading-tight ${x.stamp.rarity === 'legend' ? 'bg-[#ffc93c] text-[#10243a]' : 'text-white'}`}>{x.fresh ? (x.stamp.rarity === 'common' ? L('Nouveau', 'New') : RARITY[x.stamp.rarity].name) : L(`Double, +${x.swap} mi`, `Duplicate, +${x.swap} mi`)}</span></span> : <span className="es-stamp block" style={{ '--r': '3.5px', '--face': '#fffdf6' } as React.CSSProperties}><span className="flex aspect-[4/5] items-center justify-center bg-[#dfe7ef]"><Mail className="h-8 w-8 text-[#8fa3b8]" /></span></span>}
                  </motion.button>
                );
              })}
            </div>
            <div className="mt-4 flex min-h-[84px] flex-col items-center gap-3">
              {series.length > 0 && all && <p className="text-xl font-bold">{L(`Série complète : ${series.join(', ')} !`, `Series complete: ${series.join(', ')}!`)}</p>}
              {all && back > 0 && <p className="text-lg text-ink-2">{L(`Les doubles sont échangés contre ${back} miles.`, `Duplicates swapped for ${back} miles.`)}</p>}
              <div className="flex flex-wrap justify-center gap-3">{!all ? <button className="es-btn2" onClick={() => pulls.forEach((_, i) => window.setTimeout(() => flip(i), i * 170))} data-testid="flip-all">{L('Tout retourner', 'Turn them all over')}</button> : <>{again && <button className="es-btn" onClick={again} data-testid="again">{packs()[p.id] ? L('Ouvrir la suivante', 'Open the next one') : L(`Encore une, ${num(cost(p))} miles`, `One more, ${num(cost(p))} miles`)}</button>}<button className="es-btn2" onClick={onClose}>{L('Ranger dans l’album', 'Put them in the album')}</button></>}</div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
