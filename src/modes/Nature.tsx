import { HelpCircle } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import { Choice } from '../components/Choice';
import { WorldMap } from '../components/maps';
import { Spot, SpotName } from '../components/Relief';
import { clock, Flag, Modal, num, Postmark } from '../components/ui';
import type { Mode } from '../data/modes';
import { FAMILIES, FEATURE, FEATURES, type Family, type Feature } from '../data/nature';
import { sfx } from '../lib/audio';
import { shut } from '../lib/conquest';
import { L } from '../lib/i18n';
import { count, found, hidden, PLACE, reveal, total, trial } from '../lib/nature';
import { useStore } from '../lib/storage';
import { BY_ID } from '../lib/world';

const LAND = '#e9efe0';
const blank = () => LAND;
const none = () => 'none';
const WHO: Record<Family, string> = { river: L('Un fleuve sans nom', 'A nameless river'), range: L('Des montagnes sans nom', 'Nameless mountains'), desert: L('Un désert sans nom', 'A nameless desert'), sea: L('Une mer sans nom', 'A nameless sea'), lake: L('Un lac sans nom', 'A nameless lake') };
const spotAt = (id: string): [number, number, number] => [PLACE[id].lon, PLACE[id].lat, PLACE[id].zoom];

export function NatureMode({ meta }: { meta: Mode }) {
  useStore();
  const own = found();
  const n = Object.keys(own).length;
  const [help, setHelp] = useState(false);
  const [fam, setFam] = useState<Family>(() => FAMILIES.find((f) => count(f.id) < total(f.id))?.id ?? 'river');
  const [sel, setSel] = useState<string | null>(null);
  const [focus, setFocus] = useState<[number, number, number] | null>([15, 25, 1]);
  const [play, setPlay] = useState<string | null>(null);
  const panel = useRef<HTMLDivElement>(null);
  const list = FEATURES.filter((f) => f.kind === fam);
  const choose = (id: string, move = false) => {
    sfx.paper();
    setSel(id);
    setFam(FEATURE[id].kind);
    if (move) setFocus(spotAt(id));
    if (window.innerWidth < 1024) window.setTimeout(() => panel.current?.scrollIntoView({ block: 'nearest', behavior: 'smooth' }), 60);
  };
  const next = () => {
    const left = FEATURES.filter((f) => !own[f.id] && !shut(`nat:${f.id}`));
    const pool = left.filter((f) => f.kind === fam);
    const l = pool.length ? pool : left;
    if (l.length) choose(l[Math.floor(Math.random() * l.length)].id, true);
  };
  const f = sel ? FEATURE[sel] : null;
  const rest = FEATURES.length - n;
  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:pt-10">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl"><h1 className="text-5xl leading-none sm:text-6xl">{meta.name}</h1><p className="mt-2 text-lg text-white/90">{n ? L(`${n} ${n > 1 ? 'lieux découverts' : 'lieu découvert'} sur ${FEATURES.length}.`, `${n} of ${FEATURES.length} places discovered.`) : meta.text}</p></div>
        <button className="es-onsea !px-3" onClick={() => setHelp(true)} aria-label={L('Règles du jeu', 'Rules')} title={L('Règles du jeu', 'Rules')}><HelpCircle className="h-5 w-5" /></button>
      </header>
      <div className="mb-3 flex flex-wrap gap-2" role="tablist">{FAMILIES.map((x) => <button key={x.id} role="tab" aria-selected={fam === x.id} onClick={() => (sfx.click(), setFam(x.id), setSel(null))} className={`flex items-center gap-2 border-2 px-3 py-1.5 font-semibold ${fam === x.id ? 'border-white bg-white text-[#10243a]' : 'border-white/45 text-white hover:border-white'}`} data-testid={`fam-${x.id}`}><span className="h-4 w-4 border-2 border-[#10243a]" style={{ background: x.color }} />{x.name} <span className="font-gauge text-sm">{count(x.id)}/{total(x.id)}</span></button>)}</div>
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
        <WorldMap className="h-[46vh] min-h-[300px] lg:h-[540px]" fill={blank} smallFill={none} focus={focus} onPick={(id) => id.startsWith('n:') && choose(id.slice(2))}>
          <g>{list.map((x) => <Spot key={x.id} f={x} known={!!own[x.id]} on={sel === x.id} hit />)}{list.filter((x) => own[x.id]).map((x) => <SpotName key={`t${x.id}`} f={x} />)}</g>
        </WorldMap>
        <div ref={panel} className="es-sheet scroll-mt-20 p-5" data-testid="nat-panel">
          {!f ? (
            <>
              <h2 className="text-4xl">{rest ? L('Carte à compléter', 'A map to complete') : L('La carte est complète', 'The map is complete')}</h2>
              <p className="mt-2 text-lg text-ink-2">{rest ? L('Les tracés en pointillés n’ont pas encore de nom. Touches-en un pour partir l’explorer.', 'Dashed shapes have no name yet. Tap one to set off and explore it.') : L('Tous les lieux ont retrouvé leur nom.', 'Every place has its name back.')}</p>
              {rest > 0 && <button className="es-btn mt-5 w-full" onClick={next} data-testid="nat-next">{L('En choisir un au hasard', 'Pick one at random')}</button>}
            </>
          ) : own[f.id] ? (
            <Known f={f} onNext={rest ? next : null} />
          ) : (
            <Mystery key={f.id} f={f} onNext={next} onGo={() => (sfx.click(), setPlay(f.id))} />
          )}
        </div>
      </div>
      <ul className="mt-6 flex flex-wrap gap-2">{list.map((x) => <li key={x.id}><button onClick={() => (choose(x.id, true), window.scrollTo({ top: 0, behavior: 'smooth' }))} className={`px-3 py-1.5 text-lg font-semibold ${own[x.id] ? 'bg-paper text-ink hover:bg-paper-3' : 'border-2 border-dashed border-white/50 text-white hover:border-white'}`}>{own[x.id] ? x.name : L('À découvrir', 'To discover')}</button></li>)}</ul>
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}><ul className="space-y-3 text-lg">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul></Modal>
      <Modal open={!!play} onClose={() => setPlay(null)} title={L('Exploration', 'Exploration')} wide>{play && <Trial key={play} id={play} onClose={() => (setFocus(spotAt(play)), setPlay(null))} />}</Modal>
    </section>
  );
}
function Known({ f, onNext }: { f: Feature; onNext: (() => void) | null }) {
  return (
    <>
      <h2 className="text-4xl">{f.name}</h2>
      <p className="mt-2 text-xl font-semibold">{f.kind === 'river' ? L(`${num(f.size!)} km, jusqu’à : ${f.key}`, `${num(f.size!)} km, flowing into the ${f.key}`) : f.kind === 'range' ? L(`Point culminant : ${f.key}, ${num(f.size!)} m`, `Highest point: ${f.key}, ${num(f.size!)} m`) : ''}</p>
      <p className="mt-2 text-lg text-ink-2">{f.fact}</p>
      {f.lands && <ul className="mt-4 flex flex-wrap gap-2">{f.lands.map((id) => <li key={id} title={BY_ID[id].name}><Flag id={id} className="h-7 w-10" /><span className="sr-only">{BY_ID[id].name}</span></li>)}</ul>}
      {onNext && <button className="es-btn mt-5 w-full" onClick={onNext}>{L('Explorer un autre lieu', 'Explore another place')}</button>}
    </>
  );
}
function Mystery({ f, onGo, onNext }: { f: Feature; onGo: () => void; onNext: () => void }) {
  useStore(1000);
  const wait = shut(`nat:${f.id}`);
  return (
    <>
      <h2 className="text-4xl">{WHO[f.kind]}</h2>
      <p className="mt-2 text-lg text-ink-2">{L('Trois questions pour lui rendre son nom. Deux bonnes réponses suffisent.', 'Three questions to give it back its name. Two right answers are enough.')}</p>
      <button className="es-btn mt-5 w-full" disabled={wait > 0} onClick={onGo} data-testid="nat-trial">{wait ? L(`À retenter dans ${clock(wait)}`, `Try again in ${clock(wait)}`) : L('Partir explorer', 'Go exploring')}</button>
      {wait > 0 && <button className="es-btn2 mt-3 w-full" onClick={onNext}>{L('Explorer un autre lieu', 'Explore another place')}</button>}
    </>
  );
}
function Trial({ id, onClose }: { id: string; onClose: () => void }) {
  const f = FEATURE[id];
  const qs = useMemo(() => trial(id), [id]);
  const [marks, setMarks] = useState<boolean[]>([]);
  const step = (ok: boolean) => {
    const m = [...marks, ok];
    setMarks(m);
    if (m.length < 3) return;
    const good = m.filter(Boolean).length;
    if (good >= 2) (reveal(id, good === 3 ? 22 : 15), sfx.conquer());
    else (hidden(id), sfx.defeat());
  };
  if (marks.length < 3) {
    const q = qs[marks.length];
    const view = q.map && <WorldMap className="h-56 w-full sm:h-72" fill={blank} smallFill={none} focus={spotAt(id)}><Spot f={f} known /></WorldMap>;
    return <Choice key={marks.length} ask={q.ask} big={q.big} view={view || undefined} options={q.options.map((o) => ({ ...o, show: o.flag ? 'flag' : undefined }))} answer={q.answer} back={q.back} step={`${marks.length + 1}/3`} onDone={step} />;
  }
  const won = marks.filter(Boolean).length >= 2;
  return (
    <div className="flex flex-col items-center text-center" data-testid="nat-end">
      <Postmark thunk top={won ? L('Découvert', 'Discovered') : L('Égaré', 'Lost')} main={f.name} size={180} color={won ? undefined : 'rgb(var(--ink-2))'} />
      <h3 className="mt-3 text-4xl">{won ? L('Un nom de plus sur la carte', 'One more name on the map') : L('Il garde son secret', 'It keeps its secret')}</h3>
      <p className="mt-2 max-w-md text-lg text-ink-2">{won ? f.fact : L('Tu pourras retenter dans quelques minutes.', 'You can try again in a few minutes.')}</p>
      <button className="es-btn mt-5" onClick={onClose} autoFocus data-testid="nat-close">{L('Retour à la carte', 'Back to the map')}</button>
    </div>
  );
}
