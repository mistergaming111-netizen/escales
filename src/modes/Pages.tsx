import { motion } from 'framer-motion';
import { Check, Lock, Mail, Pencil, Plane, Search } from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import { DaysPanel } from '../components/Days';
import { Till } from './Conquest';
import { arc, Globe, Outline, WorldMap } from '../components/maps';
import { clock, Flag, Modal, num, Postmark, SavePanel, SearchBox } from '../components/ui';
import { DESTINATIONS, factOf } from '../data/facts';
import { MODES } from '../data/modes';
import { sfx } from '../lib/audio';
import { income, lands, levelOf, MEDALS } from '../lib/conquest';
import { L } from '../lib/i18n';
import { buy, cover, COVERS, INKS, MAPS, owned, wear, worn, type Ware } from '../lib/look';
import { archiveDays, formatDate, hashString } from '../lib/random';
import { base, bestPlane, cards, dailyDone, FEATS, feats, flight, land, mail, MAIL, miles, openMail, payTask, planes, PLANES, quote, rank, read, spend, statOf, todayTasks, unlock, useStore, visas, write, zoneCount } from '../lib/storage';
import { BY_ID, COUNTRIES, distance, fold, ZONES, zoneName, type Country, type Zone } from '../lib/world';

type Go = (to: string) => void;
const Head = ({ title, text, right }: { title: string; text: string; right?: React.ReactNode }) => (
  <header className="mb-7 flex flex-wrap items-end justify-between gap-4 text-white">
    <div className="max-w-xl"><h1 className="text-6xl leading-none sm:text-7xl">{title}</h1><p className="mt-2 text-lg text-white/90">{text}</p></div>
    {right}
  </header>
);
const Purse = () => <p className="bg-paper px-5 py-2.5 text-ink" data-testid="miles"><b className="font-gauge text-2xl">{num(miles())}</b> miles</p>;
const Wrap = ({ children }: { children: React.ReactNode }) => <section className="mx-auto max-w-6xl px-4 pb-20 pt-8 sm:pt-12">{children}</section>;

/* ---------- Fiche d'un pays ---------- */
export function CountrySheet({ c, onClose, onPick }: { c: Country | null; onClose: () => void; onPick: (c: Country) => void }) {
  const [keep, setKeep] = useState(c);
  useEffect(() => {
    if (c) setKeep(c);
  }, [c]);
  const k = c ?? keep;
  const visa = k && visas()[k.id];
  const land = k && lands()[k.id];
  return (
    <Modal open={!!c} onClose={onClose} title={k?.name ?? ''} wide>
      {k && (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-[220px_1fr]">
          <div className="space-y-4">
            <Flag id={k.id} className="h-auto w-full" />
            <div className="bg-sea p-3"><Outline id={k.id} className="w-full" fill={`var(--land-${hashString(k.id) % 5})`} /></div>
            {visa && <div className="flex justify-center"><Postmark top={L('Visa', 'Visa')} main={k.name} bottom={formatDate(visa)} size={150} /></div>}
          </div>
          <div>
            <dl className="divide-y-2 divide-ink-3 text-lg">
              {[[L('Capitale', 'Capital'), CAPITAL_NOTE[k.id] ?? k.capital], [L('Région', 'Region'), `${zoneName(k.zone)}, ${k.sub}`], [L('Population', 'Population'), num(k.pop)], [L('Superficie', 'Area'), `${num(k.area)} km²`], [L('Langues', 'Languages'), k.languages.join(', ')], [L('Monnaie', 'Currency'), k.currencies.join(', ')]].map(([a, b]) => <div key={a} className="flex gap-4 py-2.5"><dt className="w-28 shrink-0 text-ink-2">{a}</dt><dd className="font-semibold">{b}</dd></div>)}
            </dl>
            {land && <p className="mt-4 text-lg font-semibold">{L('Conquête :', 'Conquest:')} {MEDALS[levelOf(land)]}</p>}
            {factOf(k.id) && <p className="mt-4 bg-paper-2 p-4 text-lg">{factOf(k.id)}</p>}
            {k.near.length > 0 && <><h3 className="mb-2 mt-5 text-2xl">{L('Voisins', 'Neighbours')}</h3><div className="flex flex-wrap gap-2">{k.near.map((n) => <button key={n} onClick={() => (sfx.paper(), onPick(BY_ID[n]))} className="flex items-center gap-2 border-2 border-ink-3 px-2.5 py-1.5 font-semibold hover:border-ink"><Flag id={n} className="h-4 w-6" /> {BY_ID[n].name}</button>)}</div></>}
          </div>
        </div>
      )}
    </Modal>
  );
}
const CAPITAL_NOTE: Record<string, string> = {
  ISR: L('Jérusalem, statut contesté', 'Jerusalem, disputed status'), PSE: L('Ramallah, siège administratif', 'Ramallah, administrative seat'), ZAF: L('Pretoria, Le Cap et Bloemfontein', 'Pretoria, Cape Town and Bloemfontein'), BOL: L('Sucre, gouvernement à La Paz', 'Sucre, with the government in La Paz'),
  LKA: L('Sri Jayawardenapura Kotte', 'Sri Jayawardenepura Kotte'), NRU: L('Aucune officielle, gouvernement à Yaren', 'None official, government in Yaren'),
};

/* ---------- Atlas ---------- */
export function Atlas() {
  const [q, setQ] = useState('');
  const [zone, setZone] = useState<Zone | ''>('');
  const [open, setOpen] = useState<Country | null>(null);
  const list = useMemo(() => COUNTRIES.filter((c) => (!zone || c.zone === zone) && (!q || c.both.concat(c.capital).some((n) => fold(n).includes(fold(q))))).sort((a, b) => a.name.localeCompare(b.name)), [q, zone]);
  const have = visas();
  return (
    <Wrap>
      <Head title={L('Atlas', 'Atlas')} text={L('Les 197 pays, avec leur fiche. Touche la carte ou cherche un nom.', 'All 197 countries, each with its file. Tap the map or search for a name.')} />
      <WorldMap className="h-[46vh] min-h-[260px]" onPick={(id) => id && (sfx.paper(), setOpen(BY_ID[id]))} />
      <div className="my-5 flex flex-wrap gap-2">
        <label className="relative min-w-[220px] flex-1"><Search className="absolute left-3 top-3.5 h-5 w-5 text-ink-2" /><input className="es-input !pl-11" value={q} onChange={(e) => setQ(e.target.value)} placeholder={L('Pays ou capitale', 'Country or capital')} aria-label={L('Chercher dans l’atlas', 'Search the atlas')} /></label>
        {ZONES.map((z) => <button key={z.id} aria-pressed={zone === z.id} onClick={() => (sfx.click(), setZone(zone === z.id ? '' : z.id))} className={zone === z.id ? 'border-2 border-white bg-white px-4 py-2 font-semibold text-[#10243a]' : 'es-onsea'}>{z.name}</button>)}
      </div>
      <ul className="grid grid-cols-1 gap-1.5 sm:grid-cols-2 lg:grid-cols-3">
        {list.map((c) => <li key={c.id}><button onClick={() => (sfx.paper(), setOpen(c))} className="flex w-full items-center gap-3 bg-paper px-3 py-2.5 text-left text-ink hover:bg-paper-3" data-testid="atlas-row"><Flag id={c.id} className="h-8 w-11 shrink-0" /><span className="min-w-0 flex-1"><span className="block truncate text-lg font-semibold leading-tight">{c.name}</span><span className="block truncate text-ink-2">{c.capital}</span></span>{have[c.id] && <Check className="h-5 w-5 text-stamp" aria-label={L('Visa obtenu', 'Visa collected')} />}</button></li>)}
      </ul>
      {!list.length && <p className="bg-paper p-5 text-lg text-ink">{L('Aucun pays ne correspond. Essaie un autre nom.', 'No country matches. Try another name.')}</p>}
      <CountrySheet c={open} onClose={() => setOpen(null)} onPick={setOpen} />
    </Wrap>
  );
}

/* ---------- Passeport ---------- */
export function Passport({ go }: { go: Go }) {
  useStore();
  const have = visas();
  const [zone, setZone] = useState<Zone>('eur');
  const [open, setOpen] = useState<Country | null>(null);
  const [edit, setEdit] = useState(false);
  const r = rank();
  const n = Object.keys(have).length;
  const name = read('name', '');
  const list = COUNTRIES.filter((c) => c.zone === zone).sort((a, b) => (have[b.id] ? 1 : 0) - (have[a.id] ? 1 : 0) || a.name.localeCompare(b.name));
  const got = feats();
  return (
    <Wrap>
      <Head title={L('Passeport', 'Passport')} text={L('Un visa par pays trouvé, au premier jeu où tu le reconnais.', 'One visa per country found, the first time you recognise it in a game.')} />
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[320px_1fr]">
        <div className="flex min-h-[420px] flex-col items-center justify-between rounded-r-2xl border-2 border-[#10243a] p-7 text-center text-[#f3d98b]" style={{ background: cover().css }}>
          <p className="bg-[#10243a]/75 px-3 font-head text-3xl font-bold">{L('Passeport', 'Passport')}</p>
          <svg viewBox="0 0 100 100" className="w-32 bg-[#10243a]/75 p-2" fill="none" stroke="currentColor" strokeWidth="3"><circle cx="50" cy="50" r="38" /><path d="M50 12c-19 19-19 57 0 76M50 12c19 19 19 57 0 76M12 50h76M18 30h64M18 70h64" /></svg>
          <div className="w-full bg-[#10243a]/85 p-3">
            {edit ? <input autoFocus maxLength={18} defaultValue={name} aria-label={L('Ton nom', 'Your name')} className="w-full bg-transparent text-center font-head text-3xl font-bold focus:outline-none" onBlur={(e) => (write('name', e.target.value.trim()), setEdit(false))} onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()} data-testid="name-input" /> : <button className="inline-flex items-center gap-2 font-head text-3xl font-bold" onClick={() => setEdit(true)} data-testid="name">{name || L('Ton nom ici', 'Your name here')} <Pencil className="h-4 w-4" /></button>}
            <p className="text-lg">{r.name}</p>
          </div>
        </div>
        <div className="space-y-5">
          <div className="es-sheet p-5">
            <div className="flex flex-wrap justify-between gap-4 text-lg"><span><b className="font-gauge text-3xl" data-testid="visa-count">{n}</b>/197 visas</span><span><b className="font-gauge text-3xl">{num(r.score)}</b> points</span><span><b className="font-gauge text-3xl">{num(miles())}</b> miles</span><span><b className="font-gauge text-3xl">{got.length}</b>/{FEATS.length} {L('succès', 'achievements')}</span></div>
            <div className="mt-4 h-4 border-2 border-ink bg-paper-3"><div className="h-full bg-sun" style={{ width: `${r.to ? ((r.score - r.from) / (r.to - r.from)) * 100 : 100}%` }} /></div>
            <p className="mt-1.5 text-ink-2">{r.to ? L(`Encore ${num(r.to - r.score)} points avant le rang suivant`, `${num(r.to - r.score)} points to the next rank`) : L('Tu as atteint le dernier rang.', 'You’ve reached the top rank.')}</p>
          </div>
          <div className="es-sheet grid grid-cols-1 gap-x-8 p-5 sm:grid-cols-2">
            {ZONES.map((z) => { const [a, b] = zoneCount(z.id); return <button key={z.id} onClick={() => setZone(z.id)} className="flex items-center gap-3 border-b-2 border-ink-3 py-2.5 text-left hover:bg-paper-2"><span className="w-36 font-semibold">{z.name}</span><span className="h-2.5 flex-1 bg-paper-3"><span className="block h-full bg-stamp" style={{ width: `${(a / b) * 100}%` }} /></span><span className="font-gauge text-sm">{a}/{b}</span></button>; })}
          </div>
        </div>
      </div>

      <div className="es-sheet mt-6 p-5">
        <div className="mb-5 flex flex-wrap gap-2">{ZONES.map((z) => <button key={z.id} aria-pressed={zone === z.id} onClick={() => (sfx.paper(), setZone(z.id))} className={`border-2 px-3 py-1.5 font-semibold ${zone === z.id ? 'border-ink bg-paper-3' : 'border-ink-3 hover:border-ink'}`}>{z.name}</button>)}</div>
        <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-5 lg:grid-cols-7">
          {list.map((c) => <li key={c.id} className="flex items-center justify-center">{have[c.id] ? <button onClick={() => setOpen(c)} aria-label={c.name} data-testid="visa"><Postmark top={L('Entrée', 'Entry')} main={c.name} bottom={formatDate(have[c.id])} size={100} color={INK_OF(c.id)} /></button> : <span className="flex h-[96px] w-[96px] items-center justify-center rounded-full border-2 border-dashed border-ink-3 font-gauge text-ink-2" title={L('Pays à trouver', 'Country to find')}>?</span>}</li>)}
        </ul>
      </div>

      <h2 className="mb-3 mt-10 text-4xl text-white">{L('Statistiques', 'Statistics')}</h2>
      <div className="es-sheet overflow-x-auto p-5">
        <table className="w-full min-w-[520px] text-left text-lg">
          <thead><tr className="border-b-2 border-ink">{[L('Jeu', 'Game'), L('Parties', 'Played'), L('Gagnées', 'Won'), L('Série', 'Streak'), L('Meilleure série', 'Best streak')].map((h) => <th key={h} className="py-1.5 pr-3 font-semibold">{h}</th>)}</tr></thead>
          <tbody>{MODES.map((m) => { const s = statOf(m.key); return <tr key={m.key} className="border-b border-ink-3"><td className="py-1.5 pr-3"><button className="py-1.5 text-left font-semibold hover:underline" onClick={() => go(m.route)}>{m.name}</button></td><td className="font-gauge">{s.played}</td><td className="font-gauge">{s.won}</td><td className="font-gauge">{m.daily ? s.streak : ''}</td><td className="font-gauge">{m.daily ? s.max : ['duel', 'boss', 'friend', 'conquest'].includes(m.key) ? '' : s.best}</td></tr>; })}</tbody>
        </table>
      </div>

      <h2 className="mb-3 mt-10 text-4xl text-white">{L('Succès', 'Achievements')}</h2>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {FEATS.map((x) => { const ok = got.includes(x.id); return <li key={x.id} className={`flex items-center gap-3 px-4 py-3 ${ok ? 'bg-paper text-ink' : 'bg-sea-deep text-white'}`}>{ok ? <Check className="h-6 w-6 shrink-0 text-stamp" /> : <Lock className="h-5 w-5 shrink-0 opacity-70" />}<span><span className="block font-semibold leading-tight">{x.secret && !ok ? L('Succès secret', 'Secret achievement') : x.name}</span><span className={ok ? 'text-ink-2' : 'text-white/85'}>{x.secret && !ok ? L('À toi de le découvrir.', 'Yours to discover.') : x.text}</span></span></li>; })}
      </ul>
      <div className="mt-10"><SavePanel /></div>
      <CountrySheet c={open} onClose={() => setOpen(null)} onPick={setOpen} />
    </Wrap>
  );
}
const INK_OF = (id: string) => (hashString(id) % 3 === 0 ? undefined : `rgb(${INKS[hashString(`${id}e`) % INKS.length].rgb})`);

/* ---------- Comptoir ---------- */
export function Desk() {
  useStore(1000);
  const f = flight();
  const m = mail();
  const [to, setTo] = useState<Country | null>(null);
  const [got, setGot] = useState<{ c: Country; pay: number; card: boolean } | null>(null);
  const [open, setOpen] = useState<Country | null>(null);
  const from = BY_ID[base()];
  const have = cards();
  const plan = to && quote(distance(from.cap, to.cap));
  const ideas = useMemo(() => {
    const left = DESTINATIONS.filter((d) => !have.includes(d) && d !== from.id);
    return (left.length ? left : DESTINATIONS.filter((d) => d !== from.id)).sort((a, b) => distance(from.cap, BY_ID[a].cap) - distance(from.cap, BY_ID[b].cap)).filter((_, i, a) => a.length < 7 || i % Math.floor(a.length / 6) === 0).slice(0, 6);
  }, [from.id, have.length]); // eslint-disable-line react-hooks/exhaustive-deps
  const path = useMemo(() => (f ? arc(f.from, f.to) : to ? arc(from.id, to.id) : undefined), [f?.to, to, from.id]); // eslint-disable-line react-hooks/exhaustive-deps
  const part = f ? Math.min(1, (Date.now() - f.out) / (f.back - f.out)) : 0;
  const here = path ? path[Math.round(part * (path.length - 1))] : ([from.cap[1], from.cap[0]] as [number, number]);
  const focus: [number, number] = f ? here : to && path ? path[20] : here;
  const plane = bestPlane();
  const nextPlane = PLANES.find((p) => !planes().includes(p.id));
  return (
    <Wrap>
      <Head title={L('Le comptoir', 'The travel desk')} text={L('Tout ce qui rapporte des miles, même quand tu ne joues pas.', 'Everything that earns miles, even when you’re not playing.')} right={<div className="flex flex-wrap gap-3">{income() > 0 && <Till />}<Purse /></div>} />
      <div className="mb-6"><DaysPanel /></div>
      <div className="es-sheet grid grid-cols-1 gap-6 p-5 md:grid-cols-[1fr_1.1fr]" data-testid="flights">
        <Globe focus={focus} path={path} className="mx-auto max-w-[400px]" />
        <div>
          <h2 className="text-4xl">{L('Vols', 'Flights')}</h2>
          {f ? (
            f.back > Date.now() ? (
              <div className="mt-3 text-lg"><p>{BY_ID[f.from].name}, {L('vers', 'to')} <b>{BY_ID[f.to].name}</b></p><div className="relative my-6 h-1.5 bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${part * 100}%` }} /><Plane className="absolute -top-4 h-9 w-9 -translate-x-1/2 rotate-45 fill-sun text-ink" style={{ left: `${part * 100}%` }} /></div><p>{L('Arrivée dans', 'Lands in')} <b className="font-gauge">{clock(f.back - Date.now())}</b>. {L(`Prime : ${f.pay} miles.`, `Fare: ${f.pay} miles.`)}</p><p className="mt-2 text-ink-2">{L('Tu peux fermer la page, l’avion continue.', 'You can close the page, the plane keeps flying.')}</p></div>
            ) : (
              <div className="mt-3 text-lg"><p>{L(`L’avion s’est posé : ${BY_ID[f.to].name}.`, `The plane has landed: ${BY_ID[f.to].name}.`)}</p><button className="es-btn mt-4" onClick={() => { const r = land(); if (r) (sfx.cash(), setGot({ c: BY_ID[f.to], ...r })); setTo(null); }} data-testid="land">{L(`Débarquer, +${f.pay} miles`, `Disembark, +${f.pay} miles`)}</button></div>
            )
          ) : (
            <div className="mt-3 space-y-4 text-lg">
              <p>{L('Départ :', 'From:')} <b>{from.capital}</b>, {from.name}. {L('Appareil :', 'Aircraft:')} {plane.name}.</p>
              <SearchBox onPick={setTo} used={[from.id]} placeholder={L('Choisis une destination', 'Choose a destination')} />
              <div className="flex flex-wrap gap-2">{ideas.map((d) => <button key={d} onClick={() => (sfx.click(), setTo(BY_ID[d]))} aria-pressed={to?.id === d} className={`flex items-center gap-2 border-2 px-3 py-1.5 text-base font-semibold ${to?.id === d ? 'border-ink bg-paper-3' : 'border-ink-3 hover:border-ink'}`} data-testid="idea"><Flag id={d} className="h-4 w-6" /> {BY_ID[d].name}</button>)}</div>
              {to && plan && <div className="bg-paper-2 p-4"><p><b>{to.capital}</b>, {to.name}: {num(distance(from.cap, to.cap))} km. {L('Durée', 'Flight time')} <b>{clock(plan.ms)}</b>, {L('prime', 'fare')} <b>{plan.pay} miles</b>.{!have.includes(to.id) && L(' Carte postale à recevoir.', ' A postcard to receive.')}</p><button className="es-btn mt-3" onClick={() => (sfx.plane(), write('flight', { from: from.id, to: to.id, out: Date.now(), back: Date.now() + plan.ms, pay: plan.pay }))} data-testid="takeoff"><Plane className="h-5 w-5" /> {L('Décoller', 'Take off')}</button></div>}
              {nextPlane && <button className="es-btn2 w-full !justify-between" disabled={miles() < nextPlane.price} onClick={() => spend(nextPlane.price) && (write('planes', [...planes(), nextPlane.id]), sfx.cash(), nextPlane.id === 'jet' && unlock('jet'))} data-testid="buy-plane"><span className="text-left">{L('Acheter :', 'Buy:')} {nextPlane.name}, {L(`${Math.round((1 - plane.speed / nextPlane.speed) * 100)} % plus rapide`, `${Math.round((1 - plane.speed / nextPlane.speed) * 100)}% shorter flights`)}</span><span className="font-gauge">{num(nextPlane.price)}</span></button>}
            </div>
          )}
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="es-sheet p-5" data-testid="mail">
          <h2 className="text-4xl">{L('Courrier du jour', 'Daily mail')}</h2>
          <p className="mb-4 text-lg text-ink-2">{L('Une enveloppe par jour, plus garnie chaque jour de suite.', 'One envelope a day, fuller with each day in a row.')}</p>
          <div className="mb-4 grid grid-cols-7 gap-1.5">{MAIL.map((v, i) => { const on = m.open ? i < m.n : i < m.n % 7; return <div key={v} className={`flex flex-col items-center gap-1 border-2 py-2 ${on ? 'border-ink-3 opacity-50' : !m.open && i === m.n % 7 ? 'border-stamp' : 'border-ink-3'}`}>{on ? <Check className="h-5 w-5" /> : <Mail className="h-5 w-5" />}<span className="font-gauge text-xs">{v}</span></div>; })}</div>
          <button className="es-btn" disabled={m.open} onClick={() => { openMail(); sfx.cash(); }} data-testid="open-mail">{m.open ? L('Reviens demain', 'Come back tomorrow') : L('Ouvrir l’enveloppe', 'Open the envelope')}</button>
        </div>
        <div className="es-sheet p-5" data-testid="tasks">
          <h2 className="text-4xl">{L('Missions du jour', 'Today’s missions')}</h2>
          <ul className="mt-2 divide-y-2 divide-ink-3">{todayTasks().map((t, i) => <li key={t.id} className="flex items-center gap-4 py-3"><span className="flex-1"><span className="block text-lg font-semibold">{t.text}</span><span className="mt-1 block h-2.5 bg-paper-3"><span className="block h-full bg-stamp" style={{ width: `${(t.got / t.goal) * 100}%` }} /></span></span><span className="font-gauge text-sm">{t.got}/{t.goal}</span>{t.paid ? <Check className="h-6 w-6 text-ok" aria-label={L('Encaissé', 'Collected')} /> : <button className="es-btn !px-3 !py-1" disabled={t.got < t.goal} onClick={() => payTask(i) && sfx.cash()} data-testid="pay-task">+{t.pay}</button>}</li>)}</ul>
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-4xl text-white">{L(`Cartes postales, ${have.length}`, `Postcards, ${have.length}`)}</h2>
      {have.length ? <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">{have.map((id) => <li key={id}><button onClick={() => setOpen(BY_ID[id])} className="es-stamp block w-full text-left"><span className="block bg-sea-light/60 p-3"><Outline id={id} className="mx-auto h-28" fill={`var(--land-${hashString(id) % 5})`} /></span><span className="flex items-center gap-2 px-1 pt-2 text-lg font-semibold"><Flag id={id} className="h-5 w-7" /> {BY_ID[id].name}</span></button></li>)}</ul> : <p className="bg-sea-deep p-5 text-lg text-white">{L('Ta première carte arrivera avec ton premier vol.', 'Your first postcard will come with your first flight.')}</p>}

      <Modal open={!!got} onClose={() => setGot(null)} title={L('Bien arrivé', 'Safe landing')}>
        {got && <div className="text-center"><Postmark thunk top={L('Atterrissage', 'Landing')} main={got.c.capital} size={170} /><p className="mt-3 text-2xl font-bold">+{got.pay} miles</p>{got.card && <p className="mt-1 text-lg">{L('Une nouvelle carte postale rejoint ta collection.', 'A new postcard joins your collection.')}</p>}{factOf(got.c.id) && <p className="mt-4 bg-paper-2 p-4 text-left text-lg">{factOf(got.c.id)}</p>}</div>}
      </Modal>
      <CountrySheet c={open} onClose={() => setOpen(null)} onPick={setOpen} />
    </Wrap>
  );
}

/* ---------- Boutique ---------- */
export function Shop() {
  useStore();
  const button = (w: Ware) => {
    const on = worn(w.id.split(':')[0] as 'map') === w.id;
    return on ? <p className="flex items-center justify-center gap-2 bg-ok py-2 font-semibold text-white"><Check className="h-4 w-4" /> {L('Utilisé', 'In use')}</p> : owned(w) ? <button className="es-btn2 w-full" onClick={() => (sfx.click(), wear(w.id))} data-testid="wear">{L('Utiliser', 'Use')}</button> : w.gift ? <p className="py-2 text-center text-ink-2">{L('Cadeau de saison', 'Seasonal gift')}</p> : <button className="es-btn w-full !py-1.5" disabled={miles() < w.price} onClick={() => buy(w) && sfx.cash()} data-testid="buy">{num(w.price)} miles</button>;
  };
  const item = (w: Ware, view: React.ReactNode) => <motion.li key={w.id} layout className="es-stamp"><div className="p-1">{view}<h3 className="my-2.5 text-2xl leading-none">{w.name}</h3>{button(w)}</div></motion.li>;
  return (
    <Wrap>
      <Head title={L('Boutique', 'Shop')} text={L('Les miles se gagnent en jouant et au comptoir. Rien ne s’achète avec de l’argent.', 'Miles are earned by playing and at the travel desk. Nothing here costs money.')} right={<Purse />} />
      <h2 className="mb-3 text-4xl text-white">{L('Cartes murales', 'Wall maps')}</h2>
      <ul className="mb-10 grid grid-cols-2 gap-4 lg:grid-cols-3">{MAPS.map((p) => item(p, <svg viewBox="0 0 160 90" className="w-full" style={{ background: `rgb(${p.vars.sea})` }} aria-hidden>{['BRA', 'DZA', 'IND', 'AUS', 'FRA'].map((id, i) => <g key={id} transform={`translate(${[6, 50, 88, 116, 44][i]} ${[34, 30, 14, 46, 2][i]})`}><Mini id={id} fill={p.land[i]} /></g>)}</svg>))}</ul>
      <h2 className="mb-3 text-4xl text-white">{L('Encres de tampon', 'Stamp inks')}</h2>
      <ul className="mb-10 grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">{INKS.map((w) => item(w, <div className="flex h-32 items-center justify-center bg-white"><Postmark top={L('Entrée', 'Entry')} main={L('Escales', 'Stopovers')} size={112} color={`rgb(${w.rgb})`} /></div>))}</ul>
      <h2 className="mb-3 text-4xl text-white">{L('Couvertures de passeport', 'Passport covers')}</h2>
      <ul className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{COVERS.map((w) => item(w, <div className="mx-auto h-36 w-24 rounded-r-lg border-2 border-[#10243a]" style={{ background: w.css }} />))}</ul>
    </Wrap>
  );
}
function Mini({ id, fill }: { id: string; fill: string }) {
  return <svg width="42" height="42" viewBox="0 0 100 100"><Outline id={id} fill={fill} /></svg>;
}

/* ---------- Archives ---------- */
export function Archives({ go }: { go: Go }) {
  const modes = MODES.filter((m) => m.daily);
  const [day, setDay] = useState(archiveDays()[0]);
  return (
    <Wrap>
      <Head title="Archives" text={L('Rejoue les défis des 30 derniers jours. Ils rapportent des points, sans compter dans les séries.', 'Replay challenges from the last 30 days. They earn points but don’t count towards streaks.')} />
      <ul className="mb-6 grid grid-cols-5 gap-1.5 sm:grid-cols-10">{archiveDays().map((d) => { const n = modes.filter((m) => dailyDone(m.key, d)).length; return <li key={d}><button onClick={() => (sfx.paper(), setDay(d))} aria-pressed={d === day} className={`w-full border-2 px-1 py-2 text-center ${d === day ? 'border-white bg-paper text-ink' : 'border-white/40 text-white hover:border-white'}`}><span className="block font-head text-xl font-bold leading-none">{formatDate(d).slice(0, 5)}</span><span className="font-gauge text-xs">{n}/{modes.length}</span></button></li>; })}</ul>
      <ul className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">{modes.map((m) => <li key={m.key}><button onClick={() => go(`${m.route}?d=${day}`)} className="flex w-full items-center justify-between bg-paper px-4 py-3 text-left text-xl font-semibold text-ink hover:bg-paper-3" data-testid="archive-game">{m.name}{dailyDone(m.key, day) && <Check className="h-5 w-5 text-stamp" />}</button></li>)}</ul>
    </Wrap>
  );
}
