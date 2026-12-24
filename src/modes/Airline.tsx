import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { HelpCircle, Package } from 'lucide-react';
import { Aircraft, AircraftPic } from '../components/Aircraft';
import { WorldMap } from '../components/maps';
import { clock, Flag, Modal, num } from '../components/ui';
import type { Mode } from '../data/modes';
import { advice, airIncome, arcPath, buyPlane, closeLine, company, CRAFT, CRAFTS, km, lineRate, LIVERIES, openLine, paint, parcel, parcelIn, rename, resale, sellPlane, slots, takeParcel, targets, where, type Plane } from '../lib/airline';
import { sfx } from '../lib/audio';
import { lands } from '../lib/conquest';
import { L, locale } from '../lib/i18n';
import { miles, useStore } from '../lib/storage';
import { BY_ID, project } from '../lib/world';
import { Till } from './Conquest';

type Go = (to: string) => void;
const FOG = 'rgb(var(--sea-deep))';
const dec = (n: number) => n.toLocaleString(locale(), { maximumFractionDigits: 1 });
const perHour = (n: number) => L(`${dec(n)} ${n < 2 ? 'mile' : 'miles'} par heure`, `${dec(n)} miles an hour`);
const legs = ([a, b]: [string, string]) => `${BY_ID[a].capital} – ${BY_ID[b].capital}`;

export function AirlineMode({ meta, go }: { meta: Mode; go: Go }) {
  useStore(5000);
  const own = lands();
  const n = Object.keys(own).length;
  const c = company();
  const [help, setHelp] = useState(false);
  /** Avion pour lequel on choisit une ligne, et son point de départ. */
  const [plan, setPlan] = useState<{ u: number; a: string | null } | null>(null);
  const [focus, setFocus] = useState<[number, number, number] | null>([10, 20, 1]);
  const [caught, setCaught] = useState(0);
  const [selling, setSelling] = useState<Plane | null>(null);
  const top = useRef<HTMLDivElement>(null);
  const plane = plan && c.fleet.find((p) => p.u === plan.u);
  const reach = useMemo(() => (plane && plan?.a ? targets(plane.k, plan.a) : []), [plane?.k, plan?.a, c.fleet.map((p) => p.line?.join()).join(), n]); // eslint-disable-line react-hooks/exhaustive-deps
  const ok = useMemo(() => new Set(reach.map((r) => r.b)), [reach]);
  const sign = Object.keys(own).join();
  const start = plan?.a ?? null;
  const fill = useCallback((id: string) => (!own[id] ? FOG : id === start ? '#ffc93c' : start ? (ok.has(id) ? '#7cc576' : 'rgb(var(--sea-light))') : undefined), [sign, start, ok]); // eslint-disable-line react-hooks/exhaustive-deps
  const edge = useCallback((id: string) => (own[id] ? '#10243a' : 'rgb(var(--sea))'), [sign]); // eslint-disable-line react-hooks/exhaustive-deps
  const dots = useCallback((id: string) => (own[id] ? (fill(id) ?? '#fff') : 'none'), [fill]); // eslint-disable-line react-hooks/exhaustive-deps
  const box = parcel();

  const settleLine = (a: string, b: string) => {
    if (!plan || !openLine(plan.u, a, b)) return;
    sfx.plane();
    setPlan(null);
  };
  const catchIt = () => {
    const won = takeParcel();
    if (!won) return;
    sfx.cash();
    setCaught(won);
    window.setTimeout(() => setCaught(0), 3500);
  };
  const pick = (id: string) => {
    if (id === 'parcel') return catchIt();
    if (!plan || !own[id]) return;
    sfx.click();
    if (!plan.a || !ok.has(id)) setPlan({ ...plan, a: id === plan.a ? null : id });
    else settleLine(plan.a, id);
  };
  const choose = (p: Plane) => {
    sfx.paper();
    setPlan({ u: p.u, a: null });
    top.current?.scrollIntoView({ block: 'start', behavior: 'smooth' });
  };
  const lines = c.fleet.filter((p) => p.line);
  const tips = plane ? advice(plane.k) : [];

  return (
    <section className="mx-auto max-w-6xl px-4 pb-20 pt-6 sm:pt-10">
      <header className="mb-5 flex flex-wrap items-end justify-between gap-4 text-white">
        <div className="max-w-xl"><h1 className="text-5xl leading-none sm:text-6xl">{c.name || meta.name}</h1><p className="mt-2 text-lg text-white/90">{lines.length ? L(`${lines.length} ${lines.length > 1 ? 'lignes ouvertes' : 'ligne ouverte'}, ${perHour(airIncome())}.`, `${lines.length} open ${lines.length > 1 ? 'routes' : 'route'}, ${perHour(airIncome())}.`) : meta.text}</p></div>
        <div className="flex items-stretch gap-2">{n > 0 && <Till />}<button className="es-onsea !px-3" onClick={() => setHelp(true)} aria-label={L('Règles du jeu', 'Rules')} title={L('Règles du jeu', 'Rules')}><HelpCircle className="h-5 w-5" /></button></div>
      </header>
      {n < 2 ? (
        <div className="es-sheet flex flex-wrap items-center gap-6 p-6"><AircraftPic k="prop" color={c.color} className="h-32 w-44" /><div className="flex-1 basis-64"><h2 className="text-4xl">{L('Il te faut deux pays', 'You need two countries')}</h2><p className="mt-2 text-lg text-ink-2">{L('Une ligne relie deux pays conquis. Commence par la conquête, puis reviens ouvrir ta première liaison.', 'A route links two countries you have conquered. Start with the conquest, then come back to open your first one.')}</p><button className="es-btn mt-4" onClick={() => go('conquete')}>{L('Aller à la conquête', 'Go to the conquest')}</button></div></div>
      ) : (
        <>
          <div ref={top} className="grid scroll-mt-20 grid-cols-1 gap-5 lg:grid-cols-[1fr_380px]">
            <div className="relative">
              <WorldMap className="h-[46vh] min-h-[300px] lg:h-[540px]" fill={fill} edge={edge} rest={FOG} smallFill={dots} focus={focus} onPick={pick}>
                {lines.map((p) => <path key={p.u} d={arcPath(...p.line!)} fill="none" stroke={c.color} strokeWidth="2" strokeDasharray="5 5" vectorEffect="non-scaling-stroke" pointerEvents="none" opacity={plan ? 0.35 : 0.9} />)}
                {[...new Set(lines.flatMap((p) => p.line!))].map((id) => { const [x, y] = project(BY_ID[id].cap[1], BY_ID[id].cap[0]); return <circle key={id} cx={x} cy={y} r="3" fill="#fff" stroke="#10243a" strokeWidth="1.300" style={{ transform: 'scale(var(--dot))', transformOrigin: `${x}px ${y}px`, pointerEvents: 'none' }} />; })}
                <Traffic fleet={lines} color={c.color} box={box?.u ?? null} onCatch={catchIt} dim={!!plan} />
              </WorldMap>
              {caught > 0 && <p className="es-pop absolute left-1/2 top-4 -ml-28 w-56 bg-[#ffc93c] px-4 py-2 text-center font-head text-2xl font-bold text-[#10243a]" role="status">{L(`Colis livré, +${caught} miles`, `Parcel delivered, +${caught} miles`)}</p>}
            </div>
            <div className="es-sheet p-5" data-testid="air-panel">
              {plan && plane ? (
                <>
                  <h2 className="text-4xl">{plan.a ? L('Et l’arrivée ?', 'And where to?') : L('D’où part-il ?', 'Where from?')}</h2>
                  <p className="mt-1 text-lg text-ink-2">{CRAFT[plane.k].name}, {L(`jusqu’à ${num(CRAFT[plane.k].range)} km`, `up to ${num(CRAFT[plane.k].range)} km`)}. {plan.a ? L('Touche un pays vert, ou choisis ici.', 'Tap a green country, or choose here.') : L('Touche un de tes pays, ou prends une ligne conseillée.', 'Tap one of your countries, or take a suggested route.')}</p>
                  <ul className="mt-4 max-h-[310px] space-y-2 overflow-y-auto pr-1">
                    {(plan.a ? reach.map((r) => ({ a: plan.a!, ...r })) : tips).map((r) => <li key={r.a + r.b}><button className="flex w-full items-center gap-2.5 border-2 border-ink-3 px-3 py-2 text-left hover:border-ink" onClick={() => settleLine(r.a, r.b)} data-testid="air-route"><Flag id={r.a} className="h-5 w-7 shrink-0" /><Flag id={r.b} className="h-5 w-7 shrink-0" /><span className="min-w-0 flex-1 leading-tight"><b className="block truncate">{legs([r.a, r.b])}</b><span className="text-ink-2">{num(r.km)} km</span></span><span className="font-gauge font-bold">+{dec(r.pay)}/h</span></button></li>)}
                  </ul>
                  {!(plan.a ? reach : tips).length && <p className="mt-3 text-lg">{L('Aucune ligne libre à sa portée. Conquiers un pays de plus, ou choisis un avion qui va plus loin.', 'No free route within range. Conquer another country, or choose a plane that flies further.')}</p>}
                  <button className="es-btn2 mt-4 w-full" onClick={() => (sfx.click(), setPlan(plan.a ? { ...plan, a: null } : null))}>{plan.a ? L('Changer de départ', 'Change departure') : L('Annuler', 'Cancel')}</button>
                </>
              ) : (
                <>
                  <Brand />
                  <div className="mt-5 border-t-2 border-ink-3 pt-4">
                    {box?.line ? <div className="flex items-start gap-3"><Package className="h-8 w-8 shrink-0 text-stamp" /><div><p className="text-lg font-bold leading-tight">{L('Colis express à bord', 'Express parcel on board')}</p><p className="text-ink-2">{legs(box.line)}. {L('Attrape l’avion sur la carte.', 'Catch the plane on the map.')}</p><button className="mt-1 font-semibold underline underline-offset-4" onClick={() => { const w = where(box, Date.now()); const [a, b] = box.line!; setFocus([(BY_ID[a].cap[1] + BY_ID[b].cap[1]) / 2 + w.x / 1e6, (BY_ID[a].cap[0] + BY_ID[b].cap[0]) / 2, Math.min(6, Math.max(1.2, 9000 / km(a, b)))]); }} data-testid="air-find">{L('Où est-il ?', 'Where is it?')}</button></div></div> : lines.length > 0 ? <p className="text-ink-2">{L(`Prochain colis express dans ${clock(parcelIn())}. Chaque partie gagnée l’avance de deux minutes.`, `Next express parcel in ${clock(parcelIn())}. Every game you win brings it two minutes closer.`)}</p> : <p className="text-lg text-ink-2">{c.fleet.length ? L('Ton avion attend au hangar. Donne-lui une ligne.', 'Your plane is waiting in the hangar. Give it a route.') : L('Achète un premier avion juste en dessous, puis ouvre une ligne entre deux de tes pays.', 'Buy your first plane just below, then open a route between two of your countries.')}</p>}
                  </div>
                </>
              )}
            </div>
          </div>

          <h2 className="mb-3 mt-9 text-4xl text-white">{L('Ma flotte', 'My fleet')} <span className="font-gauge text-2xl">{c.fleet.length}/{slots()}</span></h2>
          {c.fleet.length > 0 && (
            <ul className="mb-4 grid grid-cols-1 gap-3 md:grid-cols-2">
              {c.fleet.map((p) => (
                <li key={p.u} className="es-sheet flex items-center gap-3 p-3" data-testid="air-plane">
                  <AircraftPic k={p.k} color={c.color} className="h-16 w-20 shrink-0 bg-sea-light/50" />
                  <div className="min-w-0 flex-1 leading-tight"><p className="text-lg font-bold">{p.line ? legs(p.line) : CRAFT[p.k].name}</p><p className="text-ink-2">{p.line ? `${num(km(...p.line))} km, ${perHour(lineRate(p.k, ...p.line))}` : L('Au hangar', 'In the hangar')}</p></div>
                  <div className="flex shrink-0 flex-col gap-1.5"><button className={p.line ? 'es-btn2 !px-3 !py-1' : 'es-btn !px-3 !py-1 !text-lg'} onClick={() => choose(p)} data-testid="air-line">{p.line ? L('Changer', 'Change') : L('Ouvrir une ligne', 'Open a route')}</button><button className="text-ink-2 underline underline-offset-4 hover:text-ink" onClick={() => (sfx.click(), setSelling(p))}>{p.line ? L('Retirer', 'Withdraw') : L('Revendre', 'Sell')}</button></div>
                </li>
              ))}
            </ul>
          )}
          <p className="mb-5 text-white/90">{c.fleet.length >= slots() ? L('Le hangar est plein. Tous les six pays conquis, il gagne une place.', 'The hangar is full. It gains a space for every six countries you conquer.') : L('Le hangar gagne une place tous les six pays conquis.', 'The hangar gains a space for every six countries you conquer.')}</p>
          <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            {CRAFTS.map((k) => (
              <li key={k.id} className="es-stamp"><div className="flex h-full flex-col p-1"><div className="bg-sea-light/50 p-2"><AircraftPic k={k.id} color={c.color} className="h-28 w-full" /></div><h3 className="mt-3 text-2xl leading-none">{k.name}</h3><p className="mb-3 mt-1.5 flex-1 leading-snug text-ink-2">{L(`${k.seats} places, ${num(k.range)} km au plus, jusqu’à ${k.pay} miles par heure.`, `${k.seats} seats, ${num(k.range)} km at most, up to ${k.pay} miles an hour.`)}</p><button className="es-btn w-full !px-2 !py-1.5" disabled={miles() < k.price || c.fleet.length >= slots()} onClick={() => { if (buyPlane(k.id)) { sfx.cash(); const p = company().fleet.slice(-1)[0]; choose(p); } }} data-testid={`buy-${k.id}`}>{num(k.price)} miles</button></div></li>
            ))}
          </ul>
        </>
      )}
      <Modal open={help} onClose={() => setHelp(false)} title={meta.name}><ul className="space-y-3 text-lg">{meta.help.map((h) => <li key={h}>{h}</li>)}</ul></Modal>
      <Modal open={!!selling} onClose={() => setSelling(null)} title={selling ? CRAFT[selling.k].name : ''}>
        {selling && <><p className="text-lg">{selling.line ? L(`L’avion quitte la ligne ${legs(selling.line)}. Tu peux le garder au hangar ou le revendre.`, `The plane leaves the ${legs(selling.line)} route. You can keep it in the hangar or sell it.`) : L('Le revendre libère une place au hangar.', 'Selling it frees a space in the hangar.')}</p><div className="mt-5 flex flex-wrap gap-3">{selling.line && <button className="es-btn" onClick={() => (closeLine(selling.u), sfx.paper(), setSelling(null))}>{L('Garder au hangar', 'Keep in the hangar')}</button>}<button className="es-btn2" onClick={() => (sellPlane(selling.u), sfx.cash(), setSelling(null))} data-testid="air-sell">{L(`Revendre, ${num(resale(selling.k))} miles`, `Sell for ${num(resale(selling.k))} miles`)}</button></div></>}
      </Modal>
    </section>
  );
}

/** Nom et couleur de la compagnie, peints sur un avion. */
function Brand() {
  const c = company();
  const best = [...c.fleet].sort((a, b) => CRAFT[b.k].price - CRAFT[a.k].price)[0]?.k ?? 'prop';
  return (
    <>
      <div className="bg-sea-light/50"><AircraftPic k={best} color={c.color} className="h-36 w-full" /></div>
      <label className="mt-4 block font-semibold" htmlFor="air-name">{L('Nom de la compagnie', 'Airline name')}</label>
      <input id="air-name" className="es-input mt-1 !py-2" maxLength={24} value={c.name} onChange={(e) => rename(e.target.value)} placeholder={L('Air Escales', 'Stopover Air')} autoComplete="off" />
      <div className="mt-3 flex flex-wrap gap-1.5" role="radiogroup" aria-label={L('Couleur des avions', 'Plane colour')}>{LIVERIES.map((x, i) => <button key={x} role="radio" aria-checked={c.color === x} aria-label={L(`Couleur ${i + 1}`, `Colour ${i + 1}`)} onClick={() => (sfx.click(), paint(x))} className={`h-8 w-8 border-2 border-[#10243a] ${c.color === x ? 'outline outline-[3px] outline-offset-2 outline-ink' : ''}`} style={{ background: x }} />)}</div>
    </>
  );
}

/** Avions en vol. Leur position ne dépend que de l'heure : ils avancent même page fermée. */
function Traffic({ fleet, color, box, onCatch, dim }: { fleet: Plane[]; color: string; box: number | null; onCatch: () => void; dim: boolean }) {
  const refs = useRef(new Map<number, SVGGElement>());
  const list = useRef(fleet);
  list.current = fleet;
  useEffect(() => {
    const move = () => {
      const now = Date.now();
      list.current.forEach((p) => {
        const el = refs.current.get(p.u);
        if (!el) return;
        const w = where(p, now);
        el.style.transform = `translate(${w.x}px, ${w.y}px) rotate(${w.r}deg) scale(calc(var(--dot) * ${CRAFT[p.k].size}))`;
      });
    };
    move();
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      const id = window.setInterval(move, 1500);
      return () => window.clearInterval(id);
    }
    let raf = 0;
    const loop = () => (move(), (raf = requestAnimationFrame(loop)));
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [fleet.length]);
  return (
    <g opacity={dim ? 0.4 : 1}>
      {fleet.map((p) => (
        <g key={p.u} ref={(el) => void (el ? refs.current.set(p.u, el) : refs.current.delete(p.u))} style={{ pointerEvents: p.u === box ? 'auto' : 'none' }}>
          <Aircraft k={p.k} color={color} />
          {p.u === box && <g className="cursor-pointer" role="button" tabIndex={0} aria-label={L('Attraper le colis', 'Catch the parcel')} onKeyDown={(e) => e.key === 'Enter' && onCatch()} data-testid="parcel"><circle r="24" fill="#ffc93c" fillOpacity=".35" stroke="#ffc93c" strokeWidth="2.500" className="es-beat" data-id="parcel" /><g pointerEvents="none"><rect x="-8" y="-8" width="16" height="16" fill="#c98b4e" stroke="#10243a" strokeWidth="1.600" /><path d="M0-8V8M-8 0H8" stroke="#d63020" strokeWidth="2.600" /></g></g>}
        </g>
      ))}
    </g>
  );
}
