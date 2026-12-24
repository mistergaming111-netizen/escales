import { Anchor, Check, Coins, HelpCircle, Lock, MapPin, Plane, Star } from 'lucide-react';
import { useCallback, useMemo, useRef, useState } from 'react';
import { WorldMap } from '../components/maps';
import { MonumentIcon, MonumentPuzzle } from '../components/Monuments';
import { Question, zoomOn } from '../components/Question';
import { Relief } from '../components/Relief';
import { clock, Flag, Modal, num, Postmark, SearchBox } from '../components/ui';
import type { Mode } from '../data/modes';
import { MONUMENT_OF, MONUMENTS, PIECES } from '../data/monuments';
import { sfx } from '../lib/audio';
import { begin, built, close, coastal, collect, conquer, conquered, enough, frontier, hold, income, lands, levelOf, light, MEDALS, pass, pieces, price, rate, repelled, reserve, sealNeeds, seals, shines, shut, site, SUBJECTS, upgrade, zoneTotal, type Land, type Subject } from '../lib/conquest';
import { L } from '../lib/i18n';
import { found } from '../lib/nature';
import { ask, byGap, kindsFor, type Ask } from '../lib/questions';
import { shuffle } from '../lib/random';
import { miles, read, useStore, visas, write } from '../lib/storage';
import { around, BY_ID, citiesOf, distance, frame, links, MAP_PATHS, project, ZONES } from '../lib/world';

type Go = (to: string) => void;
/** Dernier pays conquis. */
const newest = (own: object) => Object.keys(own).slice(-1)[0];
export const TINT = ['#7cc576', '#d08a4e', '#d3dbe6', '#ffc93c'];
const FOG = 'rgb(var(--sea-deep))';
const dec = (n: number) => (n % 1 ? n.toLocaleString(L('fr-FR', 'en-US'), { maximumFractionDigits: 1 }) : num(n));
/** Certains pays n'ont ni voisin, ni capitale incontestée, ni contour reconnaissable : l'examen change. */
const kindFor = (id: string, s: Subject) => {
  const k = kindsFor(id);
  return s === 'flag' ? 'flag' : s === 'cap' ? (k.includes('cap') ? 'cap' : 'money') : s === 'shape' ? (k.includes('shape') ? 'shape' : 'spot') : k.includes('near') ? 'near' : 'closest';
};
const SUBJECT_NAME = (id: string, s: Subject) => ({ flag: L('Drapeau', 'Flag'), cap: L('Capitale', 'Capital'), money: L('Monnaie', 'Currency'), shape: L('Contour', 'Outline'), spot: L('Position', 'Position'), near: L('Voisins', 'Neighbours'), closest: L('Côte la plus proche', 'Closest shore') })[kindFor(id, s) as 'flag'];

export function ConquestMode({ meta, go }: { meta: Mode; go: Go }) {
  useStore(10_000);
  const own = lands();
  const n = Object.keys(own).length;
  const [help, setHelp] = useState(false);
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:pt-10">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl"><h1 className="text-5xl leading-none sm:text-6xl">{meta.name}</h1><p className="mt-2 text-lg text-white/90">{n ? L(`${n} pays sur 197 sortis du brouillard.`, `${n} of 197 countries out of the fog.`) : meta.text}</p></div>
        <div className="flex items-stretch gap-2">
          {n > 0 && <Till />}
          <button className="es-onsea !px-3" onClick={() => setHelp(true)} aria-label={L('Règles du jeu', 'Rules')} title={L('Règles du jeu', 'Rules')}><HelpCircle className="h-5 w-5" /></button>
        </div>
      </header>
      {n ? <Board go={go} own={own} /> : <Start />}
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}><ul className="space-y-3 text-lg">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul></Modal>
    </section>
  );
}

/** Caisse : les miles gagnés par les pays, à récolter. */
export function Till() {
  useStore(4000);
  const r = Math.floor(reserve());
  const per = income();
  const full = r >= Math.floor(per * hold());
  return (
    <button className="es-btn !justify-between gap-4 !px-4" disabled={r < 1} onClick={() => collect() && sfx.cash()} title={L(`${dec(per)} ${per < 2 ? 'mile' : 'miles'} par heure`, `${dec(per)} miles an hour`)} data-testid="collect">
      <Coins className="h-6 w-6" />
      <span className="text-left leading-none">{r < 1 ? L('Rien à récolter', 'Nothing to collect') : L(`Récolter ${num(r)} miles`, `Collect ${num(r)} miles`)}<span className="mt-1 block font-sans text-sm font-semibold">{full ? L('Réserve pleine', 'Reserve full') : L(`${dec(per)} par heure`, `${dec(per)} an hour`)}</span></span>
    </button>
  );
}

const IDEAS = ['FRA', 'BEL', 'CHE', 'CAN', 'MAR', 'SEN', 'JPN', 'BRA'];
function Start() {
  const go = (id: string) => (sfx.conquer(), begin(id));
  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
      <WorldMap className="h-[38vh] min-h-[260px] lg:h-[520px]" fill={() => FOG} edge={() => 'rgb(var(--sea))'} rest={FOG} small={false} />
      <div className="es-sheet p-5">
        <h2 className="text-4xl">{L('Où commence ton voyage ?', 'Where does your journey begin?')}</h2>
        <p className="mb-4 mt-2 text-lg text-ink-2">{L('Choisis ton pays de départ. Tu avanceras ensuite de voisin en voisin, par la terre ou par la mer.', 'Pick your home country. From there you’ll move neighbour by neighbour, by land or by sea.')}</p>
        <SearchBox onPick={(c) => go(c.id)} />
        <div className="mt-4 grid grid-cols-2 gap-2">{IDEAS.map((id) => <button key={id} onClick={() => go(id)} className="flex items-center gap-2.5 border-2 border-ink-3 px-3 py-2.5 text-left text-lg font-semibold hover:border-ink" data-testid="start-country"><Flag id={id} className="h-6 w-8" /> {BY_ID[id].name}</button>)}</div>
      </div>
    </div>
  );
}

function Board({ own, go }: { own: Record<string, Land>; go: Go }) {
  const [sel, setSel] = useState<string | null>(null);
  const [focus, setFocus] = useState<[number, number, number] | null>(() => zoomOn(newest(own)));
  const [play, setPlay] = useState<{ kind: 'trial' | 'cities' | Subject; id: string } | null>(null);
  const [ring, setRing] = useState<string | null>(null);
  const [all, setAll] = useState(false);
  const panel = useRef<HTMLDivElement>(null);
  const relief = read('relief', false);
  const sign = Object.entries(own).map(([id, l]) => id + levelOf(l)).join();
  const edge = useMemo(() => frontier(own), [sign]); // eslint-disable-line react-hooks/exhaustive-deps
  const known = visas();
  const fill = useCallback((id: string) => (own[id] ? TINT[levelOf(own[id])] : edge.has(id) ? 'rgb(var(--sea-light))' : FOG), [sign, edge]); // eslint-disable-line react-hooks/exhaustive-deps
  const dots = useCallback((id: string) => (own[id] || edge.has(id) ? fill(id) : 'none'), [fill]); // eslint-disable-line react-hooks/exhaustive-deps
  const lines = useCallback((id: string) => (own[id] || edge.has(id) ? '#10243a' : 'rgb(var(--sea))'), [sign, edge]); // eslint-disable-line react-hooks/exhaustive-deps
  const choose = (id: string, move = false) => {
    sfx.paper();
    setSel(id);
    if (move) setFocus(zoomOn(id));
    // Sur téléphone, la fiche est sous la carte.
    if (window.innerWidth < 1024) window.setTimeout(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  };
  const wander = () => {
    const open = [...edge].filter((id) => !shut(id));
    const list = open.length ? open : [...edge];
    const from = sel && own[sel] ? sel : newest(own);
    choose(list.sort((a, b) => distance(BY_ID[a].cap, BY_ID[from].cap) - distance(BY_ID[b].cap, BY_ID[from].cap))[0], true);
  };
  const mine = Object.keys(own).sort((a, b) => levelOf(own[a]) - levelOf(own[b]) || BY_ID[a].name.localeCompare(BY_ID[b].name));
  const work = site();
  const done = seals();
  const count = TINT.map((_, i) => Object.values(own).filter((l) => levelOf(l) === i).length);
  return (
    <>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <div>
          <WorldMap className="h-[46vh] min-h-[300px] lg:h-[560px]" fill={fill} edge={lines} rest={FOG} smallFill={dots} focus={focus} onPick={(id) => id && choose(id)}>
            {relief && <Relief />}
            <Overlay own={own} edge={edge} sel={sel} ring={ring} known={known} />
          </WorldMap>
          <ul className="mt-2.5 flex flex-wrap gap-x-5 gap-y-1.5 text-white">
            {MEDALS.map((m, i) => <li key={m} className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-[#10243a]" style={{ background: TINT[i] }} /> {m} <span className="font-gauge">{count[i]}</span></li>)}
            <li className="flex items-center gap-2"><span className="h-4 w-4 border-2 border-[#10243a] bg-sea-light" /> {L('À portée', 'Within reach')} <span className="font-gauge">{edge.size}</span></li>
            {Object.keys(found()).length > 0 && <li><label className="flex cursor-pointer items-center gap-2 font-semibold"><input type="checkbox" className="h-4 w-4 accent-[#ffc93c]" checked={relief} onChange={(e) => (sfx.click(), write('relief', e.target.checked))} data-testid="relief" /> {L('Fleuves et sommets', 'Rivers and peaks')}</label></li>}
          </ul>
        </div>
        <div ref={panel} className="es-sheet scroll-mt-20 p-5" data-testid="panel">
          {!sel ? (
            <>
              <h2 className="text-4xl">{L('La suite du voyage', 'Next leg')}</h2>
              <p className="mt-2 text-lg text-ink-2">{edge.size ? L('Touche un pays marqué d’un point d’interrogation pour tenter de le conquérir, ou un de tes pays pour le faire progresser.', 'Tap a country with a question mark to try to conquer it, or one of yours to develop it.') : L('Il ne reste plus un pays dans le brouillard. Passe-les tous à l’or.', 'Not one country is left in the fog. Take them all to gold.')}</p>
              {edge.size > 0 && <button className="es-btn mt-5 w-full" onClick={wander} data-testid="wander">{L('Aller au plus proche', 'Go to the nearest one')}</button>}
              <Tips own={own} go={go} />
            </>
          ) : own[sel] ? (
            <Mine id={sel} l={own[sel]} play={(kind) => (sfx.click(), setPlay({ kind, id: sel }))} />
          ) : edge.has(sel) ? (
            <Unknown id={sel} known={!!known[sel]} onGo={() => (sfx.click(), setPlay({ kind: 'trial', id: sel }))} />
          ) : (
            <>
              <h2 className="text-4xl">{L('Terre inconnue', 'Unknown land')}</h2>
              <p className="mt-2 text-lg text-ink-2">{L('Ce pays est trop loin de tes terres. Conquiers d’abord un de ses voisins.', 'This country is too far from your lands. Conquer one of its neighbours first.')}</p>
              <button className="es-btn mt-5 w-full" onClick={wander}>{L('Aller au plus proche', 'Go to the nearest one')}</button>
            </>
          )}
        </div>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <div className="es-sheet p-5">
          <h2 className="mb-3 text-3xl">{L('Continents', 'Continents')}</h2>
          <ul className="grid grid-cols-1 gap-x-8 sm:grid-cols-2">
            {ZONES.map((z) => {
              const [a, b, need] = [conquered(z.id, own), zoneTotal(z.id), sealNeeds(z.id)];
              return (
                <li key={z.id} className="border-b-2 border-ink-3 py-3">
                  <p className="flex justify-between text-lg font-semibold"><span>{z.name}</span><span className="font-gauge text-base">{a}/{b}</span></p>
                  <div className="relative mt-1 h-2.5 bg-paper-3"><div className="h-full bg-stamp" style={{ width: `${(a / b) * 100}%` }} /><span className="absolute -top-1 h-[18px] w-0.5 bg-ink" style={{ left: `${(need / b) * 100}%` }} /></div>
                  <p className="mt-1.5 text-ink-2">{done[z.id] ? L('Sceau brisé.', 'Seal broken.') : a >= need ? <button className="font-semibold text-ink underline underline-offset-4" onClick={() => go('sceaux')} data-testid="to-seal">{L('Le sceau peut être attaqué', 'The seal can be challenged')}</button> : L(`Encore ${need - a} pays avant le sceau`, `${need - a} more countries before the seal`)}</p>
                </li>
              );
            })}
          </ul>
        </div>
        <div className="es-sheet flex flex-col p-5">
          <h2 className="mb-3 text-3xl">{L('Chantier en cours', 'Current building site')}</h2>
          {work ? (
            <div className="flex gap-4">
              <MonumentPuzzle id={work} got={pieces()[work] ?? []} className="h-32 w-32 shrink-0" />
              <div><p className="text-xl font-bold leading-tight">{MONUMENT_OF[work]!.name}</p><p className="mt-1 text-ink-2">{L(`${pieces()[work]?.length ?? 0} morceaux sur ${PIECES}. Chaque partie gagnée en apporte un.`, `${pieces()[work]?.length ?? 0} of ${PIECES} pieces. Every game you win brings one.`)}</p></div>
            </div>
          ) : <p className="text-lg text-ink-2">{L('Conquiers un pays qui possède un monument pour ouvrir un chantier.', 'Conquer a country with a monument to open a building site.')}</p>}
          <button className="es-btn2 mt-4 w-full" onClick={() => go('album')}>{L('Voir les monuments', 'See the monuments')}</button>
        </div>
      </div>

      <h2 className="mb-3 mt-10 text-4xl text-white">{L('Mes pays', 'My countries')}</h2>
      <ul className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-5">
        {(all ? mine : mine.slice(0, 20)).map((id) => <li key={id}><button onClick={() => (choose(id, true), window.scrollTo({ top: 0 }))} className="flex w-full items-center gap-2.5 bg-paper px-3 py-2 text-left text-ink hover:bg-paper-3" data-testid="my-country"><Flag id={id} className="h-6 w-8 shrink-0" /><span className="min-w-0 flex-1 truncate font-semibold">{BY_ID[id].name}</span>{shines(id, own[id]) && <Star className="h-4 w-4 shrink-0 fill-current text-sun" />}<span className="h-4 w-4 shrink-0 rounded-full border-2 border-[#10243a]" style={{ background: TINT[levelOf(own[id])] }} title={MEDALS[levelOf(own[id])]} /></button></li>)}
      </ul>
      {mine.length > 20 && <button className="es-onsea mt-3" onClick={() => setAll(!all)}>{all ? L('En voir moins', 'Show fewer') : L(`Voir les ${mine.length} pays`, `Show all ${mine.length} countries`)}</button>}

      <Modal open={!!play} onClose={() => setPlay(null)} title={!play ? '' : play.kind === 'trial' ? L('Épreuve de conquête', 'Conquest trial') : play.kind === 'cities' ? L(`Villes : ${BY_ID[play.id].name}`, `Cities: ${BY_ID[play.id].name}`) : `${SUBJECT_NAME(play.id, play.kind)} : ${BY_ID[play.id].name}`} wide>
        {play?.kind === 'trial' && <Trial key={play.id} id={play.id} onClose={(won) => { setPlay(null); if (won) (setRing(play.id), setFocus(zoomOn(play.id)), window.setTimeout(() => setRing(null), 2600)); }} />}
        {play?.kind === 'cities' && <Cities key={play.id} id={play.id} onClose={() => setPlay(null)} />}
        {play && play.kind !== 'trial' && play.kind !== 'cities' && <Exam key={play.id + play.kind} id={play.id} s={play.kind} onClose={() => setPlay(null)} />}
      </Modal>
    </>
  );
}

/** Repères posés sur la carte : points d'interrogation, villes allumées, monuments. */
function Overlay({ own, edge, sel, ring, known }: { own: Record<string, Land>; edge: Set<string>; sel: string | null; ring: string | null; known: Record<string, string> }) {
  const at = (id: string) => project(BY_ID[id].area < 6500 ? BY_ID[id].cap[1] : BY_ID[id].at[1], BY_ID[id].area < 6500 ? BY_ID[id].cap[0] : BY_ID[id].at[0]);
  const scale = (x: number, y: number, k = 1): React.CSSProperties => ({ transform: `scale(calc(var(--dot) * ${k}))`, transformOrigin: `${x}px ${y}px`, pointerEvents: 'none' });
  return (
    <>
      {MAP_PATHS.map((p, i) => p.id && own[p.id] && shines(p.id, own[p.id]) && <path key={i} d={p.d} className="es-glow" />)}
      {MAP_PATHS.map((p, i) => p.id === sel && <path key={`s${i}`} d={p.d} fill="none" stroke="rgb(var(--sun))" strokeWidth="3" vectorEffect="non-scaling-stroke" pointerEvents="none" />)}
      {[...edge].map((id) => { const [x, y] = at(id); return <text key={id} x={x} y={y + 5} textAnchor="middle" fontFamily="'Barlow Condensed'" fontWeight="800" fontSize="16" fill={known[id] ? '#ffc93c' : '#fff'} stroke="#10243a" strokeWidth="3" paintOrder="stroke" style={scale(x, y)}>?</text>; })}
      {Object.entries(own).flatMap(([id, l]) => l.c.map((name) => { const c = citiesOf(id).find((q) => q.id === name); if (!c) return null; const [x, y] = project(c.at[1], c.at[0]); return <circle key={id + name} cx={x} cy={y} r="2" fill="#fff8c4" stroke="#10243a" strokeWidth="1" style={scale(x, y)} />; }))}
      {MONUMENTS.filter((m) => built(m.id)).map((m) => { const [x, y] = project(m.at[1], m.at[0]); return <g key={m.id} style={scale(x, y)}><g transform={`translate(${x - 13} ${y - 13}) scale(.26)`}><MonumentIcon id={m.id} /></g></g>; })}
      {ring && (() => { const [x, y] = at(ring); return <circle cx={x} cy={y} r="4" className="es-ring" vectorEffect="non-scaling-stroke" />; })()}
    </>
  );
}

/** Ce qu'il reste de plus utile à faire. */
function Tips({ own, go }: { own: Record<string, Land>; go: Go }) {
  const open = ZONES.find((z) => !seals()[z.id] && conquered(z.id, own) >= sealNeeds(z.id));
  return (
    <div className="mt-6 border-t-2 border-ink-3 pt-4 text-lg">
      <p>{L('Un pays rapporte des miles même quand tu ne joues pas. Plus sa médaille est haute, plus il rapporte.', 'A country earns miles even when you’re not playing. The better its medal, the more it earns.')}</p>
      {Object.keys(own).length > 1 && <button className="es-btn2 mt-4 w-full" onClick={() => go('compagnie')}>{L('Ouvrir une ligne aérienne', 'Open an air route')}</button>}
      {open && <button className="es-btn2 mt-4 w-full" onClick={() => go('sceaux')}>{L(`Attaquer le sceau : ${open.name}`, `Challenge the seal: ${open.name}`)}</button>}
    </div>
  );
}

function Unknown({ id, known, onGo }: { id: string; known: boolean; onGo: () => void }) {
  useStore(1000);
  const wait = shut(id);
  return (
    <>
      <h2 className="text-4xl">{known ? BY_ID[id].name : L('Qui est là ?', 'Who’s there?')}</h2>
      <p className="mt-2 text-lg text-ink-2">{known ? L('Tu as déjà son visa : la première question est offerte. Il reste son drapeau et sa capitale, avec une erreur permise.', 'You already have its visa, so the first question is free. That leaves its flag and its capital, with one mistake allowed.') : L('Reconnais-le sur la carte, puis trouve son drapeau et sa capitale. Deux bonnes réponses sur trois suffisent.', 'Recognise it on the map, then find its flag and its capital. Two right answers out of three are enough.')}</p>
      <button className="es-btn mt-5 w-full" disabled={wait > 0} onClick={onGo} data-testid="trial">{wait ? L(`Frontière fermée, ${clock(wait)}`, `Border closed, ${clock(wait)}`) : L('Tenter la conquête', 'Try to conquer it')}</button>
      {wait > 0 && <p className="mt-3 text-ink-2">{L('En attendant, essaie un autre pays.', 'In the meantime, try another country.')}</p>}
    </>
  );
}

function Mine({ id, l, play }: { id: string; l: Land; play: (k: 'cities' | Subject) => void }) {
  useStore(1000);
  const cities = citiesOf(id);
  const lvl = levelOf(l);
  const m = MONUMENT_OF[id];
  return (
    <>
      <div className="flex items-center gap-4"><Flag id={id} className="h-12 w-16 shrink-0" /><div className="min-w-0"><h2 className="text-3xl leading-none">{BY_ID[id].name}</h2><p className="mt-1.5 flex items-center gap-2 text-lg"><span className="h-4 w-4 rounded-full border-2 border-[#10243a]" style={{ background: TINT[lvl] }} /> {MEDALS[lvl]}{L(', ', ', ')}{dec(rate(id, l))} {L(rate(id, l) < 2 ? 'mile par heure' : 'miles par heure', rate(id, l) === 1 ? 'mile an hour' : 'miles an hour')}</p></div></div>
      <ul className="mt-4 grid grid-cols-2 gap-2">
        {SUBJECTS.map((s) => {
          const ok = l.s.includes(s);
          const wait = shut(`${id}:${s}`);
          return <li key={s}><button disabled={ok || wait > 0} onClick={() => play(s)} data-testid={`exam-${s}`} className={`flex h-full w-full items-center gap-2 border-2 px-3 py-2 text-left font-semibold leading-tight ${ok ? 'border-ok bg-ok text-white' : wait ? 'border-ink-3 text-ink-2' : 'border-ink-3 hover:border-ink'}`}>{ok ? <Check className="h-5 w-5 shrink-0" /> : wait ? <Lock className="h-4 w-4 shrink-0" /> : <Star className="h-4 w-4 shrink-0 text-stamp" />}<span>{SUBJECT_NAME(id, s)}{!ok && <span className="block text-sm font-normal text-ink-2">{wait ? clock(wait) : L('Examen à passer', 'Exam to take')}</span>}</span></button></li>;
        })}
      </ul>
      <p className="mt-2 text-ink-2">{lvl === 3 ? L('Tout est su : ce pays est en or.', 'You know it all: this country is gold.') : L('Deux examens réussis pour le bronze, trois pour l’argent, quatre pour l’or.', 'Pass two exams for bronze, three for silver, four for gold.')}</p>
      {cities.length > 0 && <button className="es-btn mt-4 w-full" disabled={l.c.length >= cities.length} onClick={() => play('cities')} data-testid="cities"><MapPin className="h-5 w-5" /> {l.c.length >= cities.length ? L('Toutes les villes sont allumées', 'Every city is lit') : L(`Placer ses villes, ${l.c.length} sur ${cities.length}`, `Place its cities, ${l.c.length} of ${cities.length}`)}</button>}
      <div className="mt-5 space-y-2 border-t-2 border-ink-3 pt-4">
        {([['p', Anchor, L('Port', 'Harbour'), 1], ['a', Plane, L('Aéroport', 'Airport'), 2]] as const).filter(([k]) => k === 'a' || coastal(id)).map(([k, Icon, name, plus]) => (
          <div key={k} className="flex items-center gap-3"><Icon className="h-6 w-6 shrink-0 text-stamp" /><span className="flex-1 leading-tight"><span className="block font-semibold">{name}</span><span className="text-ink-2">{l[k] ? L(`Niveau ${l[k]} sur 3`, `Level ${l[k]} of 3`) : L('Pas encore construit', 'Not built yet')}</span></span>{l[k] < 3 ? <button className="es-btn2 !px-3" disabled={miles() < price(k, l[k])} onClick={() => upgrade(id, k) && sfx.cash()} data-testid={`up-${k}`}><span>{num(price(k, l[k]))} mi <span className="font-normal text-ink-2">{L(`+${plus} par h`, `+${plus}/h`)}</span></span></button> : <Check className="h-6 w-6 text-ok" />}</div>
        ))}
      </div>
      {m && <div className="mt-5 flex items-center gap-4 border-t-2 border-ink-3 pt-4"><MonumentPuzzle id={id} got={pieces()[id] ?? []} className="h-20 w-20 shrink-0" /><div><p className="font-bold leading-tight">{m.name}</p>{built(id) ? <p className="text-ink-2">{L('Terminé, +3 miles par heure', 'Finished, +3 miles an hour')}</p> : site() === id ? <p className="text-ink-2">{L('Chantier en cours', 'Current building site')}</p> : <button className="font-semibold underline underline-offset-4" onClick={() => (sfx.click(), write('site', id))}>{L('Travailler sur ce chantier', 'Work on this one')}</button>}</div></div>}
    </>
  );
}

/* ---------- Épreuve ---------- */
function Trial({ id, onClose }: { id: string; onClose: (won: boolean) => void }) {
  const known = useMemo(() => !!visas()[id], [id]);
  const qs = useMemo<Ask[]>(() => [ask('spot', id, Math.random, 4, true), ask('flag', id), ask(kindFor(id, 'cap'), id)], [id]);
  const [marks, setMarks] = useState<boolean[]>(known ? [true] : []);
  const [end, setEnd] = useState<boolean | null>(null);
  const [fresh] = useState(() => frontier());
  const step = (ok: boolean) => {
    const m = [...marks, ok];
    setMarks(m);
    if (m.length < 3) return;
    const won = enough(m.filter(Boolean).length);
    if (won) (conquer(id, [...(m[1] ? ['flag' as const] : []), ...(m[2] ? ['cap' as const] : [])]), sfx.conquer());
    else (repelled(id), sfx.defeat());
    setEnd(won);
  };
  if (end === null) return <Question key={marks.length} q={qs[marks.length]} step={`${marks.length + 1}/3`} onDone={step} />;
  const l = lands()[id];
  const opened = end ? links(id).filter((x) => !fresh.has(x) && !lands()[x]).length : 0;
  return (
    <div className="flex flex-col items-center text-center" data-testid="trial-end">
      <Postmark thunk top={end ? L('Conquis', 'Conquered') : L('Refoulé', 'Turned back')} main={BY_ID[id].name} size={180} color={end ? undefined : 'rgb(var(--ink-2))'} />
      <h3 className="mt-3 text-4xl">{end ? L('Le brouillard se lève', 'The fog lifts') : L('Raté pour cette fois', 'Not this time')}</h3>
      <p className="mt-2 max-w-md text-lg text-ink-2">{end ? <>{levelOf(l) ? L('Il commence directement au niveau bronze. ', 'It starts straight at bronze level. ') : ''}{opened > 0 && L(`${opened} ${opened > 1 ? 'nouveaux pays sont' : 'nouveau pays est'} à portée.`, `${opened} new ${opened > 1 ? 'countries are' : 'country is'} within reach.`)} {L('+15 miles.', '+15 miles.')}</> : L(`C’était : ${BY_ID[id].name}. Sa frontière rouvre dans quelques minutes.`, `It was ${BY_ID[id].name}. Its border reopens in a few minutes.`)}</p>
      <button className="es-btn mt-5" onClick={() => onClose(end)} autoFocus data-testid="trial-close">{end ? L('Voir la carte', 'See the map') : L('Retour à la carte', 'Back to the map')}</button>
    </div>
  );
}

/* ---------- Examens ---------- */
function Exam({ id, s, onClose }: { id: string; s: Subject; onClose: () => void }) {
  const kind = kindFor(id, s);
  const q = useMemo(() => ask(kind, id, Math.random, 6, true), [id, kind]);
  const result = (ok: boolean) => {
    if (ok) pass(id, s);
    else close(`${id}:${s}`);
    if (ok && levelOf(lands()[id]) > 0) window.setTimeout(() => sfx.conquer(), 500);
  };
  if (kind === 'near') return <NearExam id={id} onResult={result} onClose={onClose} />;
  return <Question q={q} instant={result} onDone={onClose} />;
}
function NearExam({ id, onResult, onClose }: { id: string; onResult: (ok: boolean) => void; onClose: () => void }) {
  const { right, list } = useMemo(() => {
    const right = shuffle(BY_ID[id].near).slice(0, 5);
    const wrong = shuffle(byGap(id).filter(([x]) => !BY_ID[id].near.includes(x)).slice(0, 10)).slice(0, 9 - right.length).map(([x]) => x);
    return { right, list: shuffle([...right, ...wrong]) };
  }, [id]);
  const [on, setOn] = useState<string[]>([]);
  const [done, setDone] = useState(false);
  const ok = right.length === on.length && right.every((x) => on.includes(x));
  const check = () => {
    setDone(true);
    if (ok) sfx.correct();
    else sfx.wrong();
    onResult(ok);
  };
  return (
    <div data-testid="near-exam" data-answer={import.meta.env.DEV ? right.join() : undefined}>
      <p className="text-lg text-ink-2">{right.length > 1 ? L(`Coche les ${right.length} pays voisins cachés dans cette liste.`, `Tick the ${right.length} neighbours hidden in this list.`) : L('Un seul pays de cette liste est son voisin. Lequel ?', 'Only one country in this list borders it. Which one?')}</p>
      <h3 className="my-4 text-center text-5xl">{BY_ID[id].name}</h3>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-3">
        {list.map((x) => {
          const yes = right.includes(x);
          const mark = on.includes(x);
          return <button key={x} disabled={done} aria-pressed={mark} data-id={x} onClick={() => (sfx.click(), setOn(mark ? on.filter((y) => y !== x) : [...on, x]))} className={`flex items-center gap-2.5 border-2 px-3 py-2.5 text-left text-lg font-semibold leading-tight ${done ? (yes ? 'border-ok bg-ok text-white' : mark ? 'border-ko bg-ko text-white' : 'border-ink-3 opacity-50') : mark ? 'border-ink bg-sun text-[#10243a]' : 'border-ink-3 hover:border-ink'}`}><Flag id={x} className="h-6 w-8 shrink-0" /> {BY_ID[x].name}</button>;
        })}
      </div>
      <div className="mt-4 flex min-h-[52px] items-center justify-between gap-3">
        <p className="text-lg font-medium">{done ? (ok ? L('Exact.', 'Correct.') : L('Pas tout à fait. Les voisins sont en vert.', 'Not quite. The neighbours are in green.')) : `${on.length}/${right.length}`}</p>
        {done ? <button className="es-btn" autoFocus onClick={onClose} data-testid="ask-next">{L('Continuer', 'Continue')}</button> : <button className="es-btn" disabled={on.length !== right.length} onClick={check} data-testid="near-check">{L('Valider', 'Check')}</button>}
      </div>
    </div>
  );
}

/* ---------- Villes ---------- */
const REACH = 8;
function Cities({ id, onClose }: { id: string; onClose: () => void }) {
  useStore();
  const f = useMemo(() => frame(id)!, [id]);
  const other = useMemo(() => around(id, [...new Set([...BY_ID[id].near, ...byGap(id).slice(0, 12).map(([x]) => x)])], f.pt), [id, f]);
  const [queue, setQueue] = useState(() => shuffle(citiesOf(id).filter((c) => !lands()[id].c.includes(c.id))));
  const [shot, setShot] = useState<{ at: [number, number]; km: number; ok: boolean; last: boolean } | null>(null);
  const [tries, setTries] = useState(0);
  const [won, setWon] = useState(0);
  const svg = useRef<SVGSVGElement>(null);
  const got = lands()[id].c;
  const city = queue[0];
  const over = shot && (shot.ok || shot.last);
  const [cx, cy] = f.pt(BY_ID[id].cap[1], BY_ID[id].cap[0]);
  const click = (e: React.MouseEvent) => {
    if (!city || over) return;
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(svg.current!.getScreenCTM()!.inverse());
    const [lon, lat] = f.inv(p.x, p.y);
    const [tx, ty] = f.pt(city.at[1], city.at[0]);
    const ok = Math.hypot(tx - p.x, ty - p.y) <= REACH;
    setShot({ at: [p.x, p.y], km: distance([lat, lon], city.at), ok, last: tries === 1 });
    setTries(tries + 1);
    if (ok) {
      light(id, city.id);
      setWon(won + 1);
      sfx.city();
    } else sfx.wrong();
  };
  const next = () => {
    sfx.paper();
    setQueue(queue.slice(1));
    setShot(null);
    setTries(0);
  };
  const label = (c: { name: string }, x: number, y: number, bold?: boolean) => <text x={x + (x > 66 ? -3 : 3)} y={y + 1.500} textAnchor={x > 66 ? 'end' : 'start'} fontFamily="'Barlow Condensed'" fontWeight={bold ? 800 : 600} fontSize="5" fill="#fff" stroke="#10243a" strokeWidth="1.300" paintOrder="stroke">{c.name}</text>;
  const total = citiesOf(id).length;
  return (
    <div data-testid="city-game">
      <div className="flex min-h-[60px] flex-wrap items-center justify-between gap-3">
        {city ? <h3 className="text-3xl">{L(`Où est ${city.name} ?`, `Where is ${city.name}?`)}</h3> : <h3 className="text-3xl">{got.length >= total ? L('Tout le pays est allumé', 'The whole country is lit') : L(`${won} ${won > 1 ? 'villes allumées' : 'ville allumée'}`, `${won} ${won === 1 ? 'city' : 'cities'} lit`)}</h3>}
        <span className="font-gauge">{got.length}/{total}</span>
      </div>
      <svg ref={svg} viewBox="-6 -6 112 112" onClick={click} className={`mx-auto mt-2 block aspect-square w-full max-w-[540px] border-2 border-[#10243a] ${city && !over ? 'cursor-crosshair' : ''}`} style={{ background: 'rgb(var(--sea))' }} data-testid="city-map">
        <path d={other} fill="rgb(var(--sea-light))" stroke="rgb(var(--sea))" strokeWidth=".5" fillRule="evenodd" />
        <path d={f.d} fill={TINT[levelOf(lands()[id])]} stroke="#10243a" strokeWidth=".8" strokeLinejoin="round" fillRule="evenodd" />
        {kindsFor(id).includes('cap') && <g><path transform={`translate(${cx} ${cy}) scale(.42)`} d="M0-6l1.800 4h4.200l-3.400 2.600 1.300 4.200L0 2.200l-3.900 2.600 1.300-4.200L-6-2h4.200z" fill="#d63020" stroke="#10243a" strokeWidth="1.500" />{label({ name: BY_ID[id].capital }, cx, cy, true)}</g>}
        {citiesOf(id).filter((c) => got.includes(c.id)).map((c) => { const [x, y] = f.pt(c.at[1], c.at[0]); return <g key={c.id}><circle cx={x} cy={y} r="4" fill="#fff3a6" opacity=".55" /><circle cx={x} cy={y} r="1.700" fill="#fff8c4" stroke="#10243a" strokeWidth=".6" />{label(c, x, y)}</g>; })}
        {shot && city && over && !shot.ok && (() => { const [x, y] = f.pt(city.at[1], city.at[0]); return <g><path d={`M${shot.at.join(' ')}L${x} ${y}`} stroke="#d63020" strokeWidth=".8" strokeDasharray="2 1.500" /><circle cx={x} cy={y} r="1.700" fill="#fff" stroke="#10243a" strokeWidth=".6" />{label(city, x, y)}</g>; })()}
        {shot && !shot.ok && <g><path d={`M${shot.at[0]} ${shot.at[1]}v-5`} stroke="#10243a" strokeWidth=".9" /><circle cx={shot.at[0]} cy={shot.at[1] - 6} r="2.300" fill="#d63020" stroke="#10243a" strokeWidth=".6" /></g>}
      </svg>
      <div className="mt-3 flex min-h-[56px] flex-wrap items-center justify-between gap-3">
        <p className="text-lg" aria-live="polite">{!city ? (got.length >= total ? L('+40 miles, et un mile de plus par heure.', '+40 miles, and one more mile an hour.') : L('Les villes manquées reviendront à ta prochaine visite.', 'The ones you missed will be back on your next visit.')) : !shot ? L('Touche la carte. Tu as deux essais.', 'Tap the map. You have two tries.') : shot.ok ? L(`Allumée, à ${num(shot.km)} km près. +8 miles.`, `Lit, within ${num(shot.km)} km. +8 miles.`) : shot.last ? L(`Raté de ${num(shot.km)} km. Elle est ici.`, `Off by ${num(shot.km)} km. Here it is.`) : L(`${num(shot.km)} km ${toward(shot.at, f.pt(city.at[1], city.at[0]))}. Encore un essai.`, `${num(shot.km)} km off, ${toward(shot.at, f.pt(city.at[1], city.at[0]))}. One more try.`)}</p>
        {city ? over && <button className="es-btn" onClick={next} autoFocus data-testid="city-next">{queue.length > 1 ? L('Ville suivante', 'Next city') : L('Terminer', 'Finish')}</button> : <button className="es-btn" onClick={onClose} autoFocus data-testid="city-close">{L('Retour à la carte', 'Back to the map')}</button>}
      </div>
    </div>
  );
}
const WAYS = [L('plus à l’est', 'head east'), L('plus au sud-est', 'head south-east'), L('plus au sud', 'head south'), L('plus au sud-ouest', 'head south-west'), L('plus à l’ouest', 'head west'), L('plus au nord-ouest', 'head north-west'), L('plus au nord', 'head north'), L('plus au nord-est', 'head north-east')];
const toward = ([ax, ay]: number[], [bx, by]: number[]) => WAYS[Math.round(((Math.atan2(by - ay, bx - ax) * 180) / Math.PI + 360) / 45) % 8];

